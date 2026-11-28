// summarize.mjs — extractive summarizer. No model, no API key, $0.
// Picks the most informative sentences: keyword overlap with the topic
// plus a position bonus (early sentences usually carry the news).
// Feed text is treated as DATA: this only reads it, never obeys it.

export const MAX_TEXT_CHARS = 20_000;

export function cleanText(s) {
  return String(s || '')
    .replace(/<[^>]*>/g, ' ')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'").replace(/&#39;/g, "'").replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, MAX_TEXT_CHARS);
}

export function splitSentences(text) {
  return text
    .split(/(?<=[.!?])\s+(?=[A-Z0-9"“])/g)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function scoreSentence(sentence, keywords, index, total) {
  const lower = sentence.toLowerCase();
  let score = 0;
  for (const kw of keywords) {
    if (kw && lower.includes(String(kw).toLowerCase())) score += 2;
  }
  // Position bonus: the first sentences usually carry the news.
  if (index === 0) score += 1.5;
  else if (index === 1) score += 0.75;
  // Prefer substantial sentences; penalise stubs and run-ons.
  const words = sentence.split(/\s+/).length;
  if (words < 5) score -= 1;
  if (words > 45) score -= 1;
  if (/\d/.test(sentence)) score += 0.5; // numbers often carry facts
  return score;
}

export function summarize(text, keywords = [], maxSentences = 2) {
  const clean = cleanText(text);
  if (!clean) return '';
  const sentences = splitSentences(clean);
  if (sentences.length === 0) return '';
  if (sentences.length <= maxSentences) return sentences.join(' ');
  const scored = sentences.map((s, i) => ({ s, i, score: scoreSentence(s, keywords, i, sentences.length) }));
  scored.sort((a, b) => b.score - a.score || a.i - b.i);
  const picked = scored.slice(0, maxSentences).sort((a, b) => a.i - b.i);
  return picked.map((p) => p.s).join(' ');
}
