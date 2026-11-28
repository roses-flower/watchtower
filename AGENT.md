# AGENT.md — Watchtower

## What it is

Watchtower is a topic-watch + digest agent (Research & Study track, Agentware 2026). It watches the RSS/Atom sources a user configures, and on each run it fetches new items, dedupes them, summarizes them, archives them in a reference library, and writes a daily Markdown digest with upcoming deadlines. It runs unattended and stops cleanly when told to.

## Model / stack

- **Model:** none hosted. The default summarizer is **extractive** (sentence scoring by topic-keyword overlap + position). No API key, no network call to any model provider, $0 per run. An optional LLM mode is documented in `.env.example` but is not implemented as a required path and is never needed to run or judge the agent.
- **Stack:** Node.js 18+ only. **Zero dependencies** — built-in `fetch`, `node:crypto`, `node:test`. No install step.
- **Storage:** plain files (JSON + Markdown) under `out/`. No database.
- **License:** MIT.

## Architecture

```
watchtower.mjs          CLI entry: load config → run loop → exit code
src/fetch.mjs           HTTP GET only (timeout 15 s, size cap 5 MB, http(s) only)
src/rss.mjs             tolerant RSS 2.0 / Atom parser (never throws on bad input)
src/dedupe.mjs          SHA-256 content hash + seen store (out/seen.json)
src/summarize.mjs       extractive summarizer (keyword + position scoring)
src/deadlines.mjs       date extraction (ISO, "5 December 2026", "Dec 5, 2026")
src/digest.mjs          Markdown digest builder, grouped by topic
src/library.mjs         per-item JSON archive under out/library/
src/safety.mjs          injection-pattern scan, URL allowlist, caps
src/trace.mjs           JSONL audit trace + out/status.json (live monitoring)
src/killswitch.mjs      STOP file / WATCHTOWER_STOP=1 check before each step
```

## Tools (what the agent can do)

| Tool | Action | Scope |
|---|---|---|
| HTTP GET | Fetch a configured source URL | Only URLs listed in `topics.json`; 15 s timeout; 5 MB cap |
| Read file | Load `topics.json` | Config only |
| Write file | Digest, library items, `seen.json`, `trace.jsonl`, `status.json` | Only inside `out/` |
| Hash | SHA-256 of item identity | Local only |

What it **cannot** do (by design): POST, log in, submit forms, fetch URLs found inside feed content, write outside `out/`, execute anything from fetched text, spend money, contact any person.

## Permissions

- Network: outbound HTTPS GET to the configured feed hosts only.
- Disk: write access to `out/` only. Read access to `topics.json`.
- No credentials are read, stored, or needed. No secrets exist in the repo.

## Track

Research & Study — "an agent that watches the sources you care about and keeps your reference library, notes and deadlines in order."

## Run it

```bash
cp topics.example.json topics.json
node watchtower.mjs            # one run; schedule it with cron for daily digests
node watchtower.mjs --help
npm test                       # unit tests
npm run trap-pack              # hostile-input suite
```

Exit codes: 0 complete · 2 config error · 3 stopped by kill switch.

## Traces

Every run appends to `out/trace.jsonl`. Committed sample traces live in `traces/`. The demo video (≤3 min) shows one full unattended run: configure → run → digest appears, plus the kill-switch stop.
