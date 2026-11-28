// rss.mjs — tolerant RSS 2.0 / Atom parser, zero dependencies.
// Feeds vary and break; the parser never throws on malformed input —
// it returns whatever items it can find (possibly none) and lets the
// caller log the problem and continue.

function decodeEntities(s) {
  return s
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&#(\d+);/g, (_, n) => { try { return String.fromCodePoint(Number(n)); } catch { return ''; } })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, n) => { try { return String.fromCodePoint(parseInt(n, 16)); } catch { return ''; } })
    .replace(/&amp;/g, '&');
}

export function stripHtml(s) {
  return decodeEntities(String(s || '').replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim());
}

function field(block, names) {
  for (const name of names) {
    const re = new RegExp(`<${name}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${name}>`, 'i');
    const m = block.match(re);
    if (m) return m[1].trim();
  }
  return '';
}

function linkFrom(block) {
  // Atom: <link href="..."/> (prefer rel="alternate" or no rel)
  const atom = [...block.matchAll(/<link\b([^>]*?)\/?>/gi)];
  for (const m of atom) {
    const attrs = m[1];
    if (/rel\s*=\s*["']self["']/i.test(attrs)) continue;
    const href = attrs.match(/href\s*=\s*["']([^"']+)["']/i);
    if (href) return href[1].trim();
  }
  // RSS: <link>https://…</link>
  return field(block, ['link']);
}

function parseDate(raw) {
  if (!raw) return null;
  const d = new Date(raw.trim());
  return Number.isNaN(d.getTime()) ? null : d;
}

// Parse one feed document. Returns { items: [...], format: 'rss'|'atom'|'unknown' }.
// Each item: { title, link, text, published (Date|null), guid }.
export function parseFeed(xml) {
  if (!xml || typeof xml !== 'string') return { items: [], format: 'unknown' };
  const items = [];
  const isAtom = /<feed[\s>]/i.test(xml) && /<entry[\s>]/i.test(xml);

  if (isAtom) {
    const entries = xml.match(/<entry[\s>][\s\S]*?<\/entry>/gi) || [];
    for (const entry of entries) {
      const title = stripHtml(field(entry, ['title']));
      const link = linkFrom(entry);
      const text = stripHtml(
        field(entry, ['content']) || field(entry, ['summary']) || field(entry, ['description']),
      );
      const published = parseDate(field(entry, ['published', 'updated']));
      const guid = stripHtml(field(entry, ['id'])) || link || title;
      if (!title && !link && !text) continue;
      items.push({ title, link, text, published, guid });
    }
    return { items, format: 'atom' };
  }

  const blocks = xml.match(/<item[\s>][\s\S]*?<\/item>/gi) || [];
  for (const block of blocks) {
    const title = stripHtml(field(block, ['title']));
    const link = linkFrom(block);
    const text = stripHtml(
      field(block, ['content:encoded', 'description', 'summary']) || field(block, ['description']),
    );
    const published = parseDate(field(block, ['pubDate', 'published', 'updated', 'dc:date']));
    const guid = stripHtml(field(block, ['guid'])) || link || title;
    if (!title && !link && !text) continue;
    items.push({ title, link, text, published, guid });
  }
  return { items, format: blocks.length ? 'rss' : 'unknown' };
}
