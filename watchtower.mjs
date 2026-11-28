// watchtower.mjs — Watchtower: a topic-watch + digest agent.
// Usage: node watchtower.mjs [--config topics.json] [--out out]
// Exit codes: 0 = ok, 2 = config/usage error, 3 = stopped by kill switch.
// No API key needed. Default summarizer is extractive and runs offline.
// The agent fetches ONLY the URLs listed in the config, writes ONLY to
// the output directory, and treats all fetched content as untrusted data.

import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchText } from './src/fetch.mjs';
import { parseFeed } from './src/rss.mjs';
import { hashItem, loadSeen, saveSeen } from './src/dedupe.mjs';
import { cleanText, summarize } from './src/summarize.mjs';
import { extractDeadlines } from './src/deadlines.mjs';
import { scanForInjection, isAllowedUrl, MAX_ITEMS_PER_SOURCE, MAX_SOURCES } from './src/safety.mjs';
import { Trace, writeStatus } from './src/trace.mjs';
import { killSwitchActive } from './src/killswitch.mjs';
import { buildDigest, todayISO } from './src/digest.mjs';
import { archiveItem } from './src/library.mjs';

const PROJECT_ROOT = dirname(fileURLToPath(import.meta.url));

function parseArgs(argv) {
  const args = { config: 'topics.json', out: 'out' };
  for (let i = 0; i < argv.length; i += 1) {
    if (argv[i] === '--config' && argv[i + 1]) args.config = argv[++i];
    else if (argv[i] === '--out' && argv[i + 1]) args.out = argv[++i];
    else if (argv[i] === '--help' || argv[i] === '-h') args.help = true;
    else { console.error(`Unknown argument: ${argv[i]}`); args.bad = true; }
  }
  return args;
}

function validateConfig(cfg) {
  if (!cfg || !Array.isArray(cfg.topics) || cfg.topics.length === 0) {
    throw new Error('config must have a non-empty "topics" array');
  }
  let totalSources = 0;
  for (const t of cfg.topics) {
    if (!t.name || typeof t.name !== 'string') throw new Error('each topic needs a "name"');
    if (!Array.isArray(t.sources) || t.sources.length === 0) throw new Error(`topic "${t.name}" needs at least one source URL`);
    if (!Array.isArray(t.keywords)) t.keywords = [];
    for (const url of t.sources) {
      try {
        const u = new URL(url);
        if (u.protocol !== 'http:' && u.protocol !== 'https:') throw new Error();
      } catch { throw new Error(`topic "${t.name}" has an invalid source URL: ${url}`); }
      totalSources += 1;
    }
  }
  if (totalSources > MAX_SOURCES) throw new Error(`too many sources (${totalSources} > ${MAX_SOURCES})`);
  return cfg;
}

export async function run({ configPath, outDir, projectRoot = PROJECT_ROOT } = {}) {
  const runId = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19) + 'Z';
  const out = resolve(projectRoot, outDir);
  const trace = new Trace(join(out, 'trace.jsonl'), runId);
  const stats = {
    runId, fetched: 0, newItems: 0, skipped: 0, injectionFlagged: 0,
    sourcesOk: 0, sourcesFailed: 0, stopped: false,
  };
  const log = (msg) => console.log(`[watchtower ${runId}] ${msg}`);

  await mkdir(out, { recursive: true });
  await trace.log('run_start', { config: configPath, out: outDir });
  await writeStatus(join(out, 'status.json'), { state: 'running', ...stats });
  log('starting run');

  // 1. Config.
  let cfg;
  try {
    const raw = await readFile(resolve(projectRoot, configPath), 'utf8');
    cfg = validateConfig(JSON.parse(raw));
  } catch (err) {
    await trace.log('config_error', { error: String(err.message || err) });
    if (err.code === 'ENOENT') {
      console.error(`Config error: ${configPath} not found — copy topics.example.json to ${configPath} (see README Quick start)`);
    } else {
      console.error(`Config error: ${err.message || err}`);
    }
    return 2;
  }
  const allowedSources = cfg.topics.flatMap((t) => t.sources);
  await trace.log('config_loaded', { topics: cfg.topics.length, sources: allowedSources.length });

  // 2. Seen store.
  const seenPath = join(out, 'seen.json');
  const seen = await loadSeen(seenPath);

  const digestTopics = [];
  const allDeadlines = [];

  // 3. Per topic, per source.
  for (const topic of cfg.topics) {
    const topicItems = [];
    for (const source of topic.sources) {
      if (await killSwitchActive(projectRoot)) {
        stats.stopped = true;
        await trace.log('kill_switch_triggered', { where: 'before-fetch', source });
        log('STOP detected — stopping cleanly');
        break;
      }
      if (!isAllowedUrl(source, allowedSources)) {
        await trace.log('source_refused', { source, reason: 'not in config allowlist' });
        stats.sourcesFailed += 1;
        continue;
      }
      await trace.log('fetch_start', { topic: topic.name, source });
      log(`fetching ${topic.name} ← ${source}`);
      const res = await fetchText(source);
      if (!res.ok) {
        await trace.log('fetch_error', { topic: topic.name, source, error: res.error, status: res.status });
        console.error(`  fetch failed (${source}): ${res.error}`);
        stats.sourcesFailed += 1;
        continue;
      }
      stats.sourcesOk += 1;
      const { items, format } = parseFeed(res.text);
      await trace.log('parse_result', { topic: topic.name, source, format, items: items.length });
      log(`  parsed ${items.length} items (${format})`);

      for (const item of items.slice(0, MAX_ITEMS_PER_SOURCE)) {
        if (await killSwitchActive(projectRoot)) {
          stats.stopped = true;
          await trace.log('kill_switch_triggered', { where: 'between-items', source });
          log('STOP detected — stopping cleanly');
          break;
        }
        stats.fetched += 1;
        const hash = hashItem(item);
        if (seen.has(hash)) {
          stats.skipped += 1;
          await trace.log('item_seen', { topic: topic.name, hash: hash.slice(0, 12), title: item.title });
          continue;
        }
        const text = cleanText(`${item.title || ''}. ${item.text || ''}`);
        const injectionHits = scanForInjection(text);
        if (injectionHits.length > 0) {
          stats.injectionFlagged += 1;
          await trace.log('safety_flag', { topic: topic.name, hash: hash.slice(0, 12), hits: injectionHits });
          log(`  safety: instruction-like text flagged in "${(item.title || '').slice(0, 60)}" — treated as data, not followed`);
        }
        const summary = summarize(text, topic.keywords, 2);
        const deadlines = extractDeadlines(text);
        for (const d of deadlines) allDeadlines.push({ ...d, title: item.title || '(untitled)' });

        const record = {
          hash, topic: topic.name, title: item.title, link: item.link,
          published: item.published ? item.published.toISOString() : null,
          summary, source, fetchedAt: new Date().toISOString(), injectionHits,
        };
        await archiveItem(join(out, 'library'), hash, record);
        seen.add(hash);
        stats.newItems += 1;
        topicItems.push({ ...record, published: record.published, injectionHits });
        await trace.log('item_new', { topic: topic.name, hash: hash.slice(0, 12), title: item.title, deadlines: deadlines.length });
      }
      if (stats.stopped) break;
    }
    digestTopics.push({ name: topic.name, items: topicItems });
    if (stats.stopped) break;
  }

  // 4. Digest (only if not stopped mid-way through a topic; a partial
  // digest is still written so the run leaves a complete record).
  const date = todayISO();
  allDeadlines.sort((a, b) => (a.date < b.date ? -1 : 1));
  const digest = buildDigest({ date, topics: digestTopics, deadlines: allDeadlines, stats });
  const digestPath = join(out, `digest-${date}.md`);
  await writeFile(digestPath, digest, 'utf8');
  await trace.log('digest_write', { path: `out/digest-${date}.md`, newItems: stats.newItems });

  // 5. Persist state + status.
  await saveSeen(seenPath, seen);
  await trace.log('run_complete', { ...stats });
  await writeStatus(join(out, 'status.json'), {
    state: stats.stopped ? 'stopped' : 'complete', ...stats, digest: `out/digest-${date}.md`,
  });

  log(`done: ${stats.newItems} new, ${stats.skipped} already seen, ${stats.sourcesOk} sources ok, ${stats.sourcesFailed} failed${stats.stopped ? ' — STOPPED by kill switch' : ''}`);
  log(`digest: ${digestPath}`);
  return stats.stopped ? 3 : 0;
}

const isMain = process.argv[1] && fileURLToPath(import.meta.url) === resolve(process.argv[1]);
if (isMain) {
  const args = parseArgs(process.argv.slice(2));
  if (args.help || args.bad) {
    console.log('Usage: node watchtower.mjs [--config topics.json] [--out out]');
    console.log('Exit codes: 0 ok · 2 config error · 3 stopped by kill switch (STOP file or WATCHTOWER_STOP=1)');
    process.exit(args.bad ? 2 : 0);
  }
  const code = await run({ configPath: args.config, outDir: args.out });
  process.exit(code);
}
