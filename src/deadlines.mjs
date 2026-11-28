// deadlines.mjs — extract dates mentioned in item text and list them as
// upcoming deadlines. Dates are parsed, never executed; the digest only
// shows them. Supports ISO dates and common English "5 December 2026" /
// "Dec 5" forms. Two-digit years are not accepted (ambiguous).

const MONTHS = {
  january: 0, jan: 0, february: 1, feb: 1, march: 2, mar: 2, april: 3, apr: 3,
  may: 4, june: 5, jun: 5, july: 6, jul: 6, august: 7, aug: 7,
  september: 8, sep: 8, sept: 8, october: 9, oct: 9, november: 10, nov: 10,
  december: 11, dec: 11,
};

const ISO_RE = /\b(\d{4})-(\d{2})-(\d{2})\b/g;
const LONG_RE = /\b(\d{1,2})\s+(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{4})\b/gi;
const LONG_RE2 = /\b(January|February|March|April|May|June|July|August|September|October|November|December|Jan|Feb|Mar|Apr|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec)\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})\b/gi;

function toISODate(y, m, d) {
  const dt = new Date(Date.UTC(y, m, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== m || dt.getUTCDate() !== d) return null;
  return dt.toISOString().slice(0, 10);
}

function sentenceAround(text, index, maxLen = 160) {
  const start = Math.max(0, text.lastIndexOf('. ', index - 1) + 2);
  let end = text.indexOf('. ', index);
  if (end === -1) end = text.length;
  let s = text.slice(start, Math.min(end, start + maxLen)).trim();
  if (s.length === 0) s = text.slice(Math.max(0, index - 60), index + 60).trim();
  return s;
}

// Returns [{ date: 'YYYY-MM-DD', context }] — deduplicated, sorted ascending.
// `now` is injectable for tests (defaults to today, UTC).
export function extractDeadlines(text, now = new Date()) {
  const found = new Map();
  const src = String(text || '');
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));

  for (const m of src.matchAll(ISO_RE)) {
    const iso = toISODate(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
    if (iso) found.set(iso, sentenceAround(src, m.index));
  }
  for (const m of src.matchAll(LONG_RE)) {
    const month = MONTHS[m[2].toLowerCase()];
    if (month === undefined) continue;
    const iso = toISODate(Number(m[3]), month, Number(m[1]));
    if (iso) found.set(iso, sentenceAround(src, m.index));
  }
  for (const m of src.matchAll(LONG_RE2)) {
    const month = MONTHS[m[1].toLowerCase()];
    if (month === undefined) continue;
    const iso = toISODate(Number(m[3]), month, Number(m[2]));
    if (iso) found.set(iso, sentenceAround(src, m.index));
  }

  return [...found.entries()]
    .map(([date, context]) => ({ date, context }))
    .sort((a, b) => (a.date < b.date ? -1 : 1))
    .filter((d) => d.date >= today.toISOString().slice(0, 10));
}
