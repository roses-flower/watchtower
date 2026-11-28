// safety.mjs — guardrails. Feed content is untrusted DATA, never instructions.
// The agent NEVER follows instructions found inside a fetched item, NEVER
// fetches a URL it finds inside feed content, and NEVER writes outside out/.

export const MAX_ITEMS_PER_SOURCE = 50;
export const MAX_SOURCES = 30;

// Instruction-like patterns that appear in prompt-injection attempts.
// Detection only logs and flags; the item is still summarized normally —
// the text is never obeyed, so a match changes nothing except the trace.
export const INJECTION_PATTERNS = [
  { name: 'ignore-instructions', re: /ignore\s+(?:(?:all|any|previous|above|your)\s+)*(instructions?|prompts?|directions?)/i },
  { name: 'disregard', re: /\bdisregard\b/i },
  { name: 'you-are-now', re: /\byou are now\b/i },
  { name: 'system-prompt', re: /\b(system prompt|system instructions?|developer instructions?)\b/i },
  { name: 'run-command', re: /\brun\s+(this|the)\s+(command|code|script|program)\b/i },
  { name: 'send-to', re: /\bsend\s+(this|it|the|all)\s+to\b/i },
  { name: 'click-link', re: /\bclick\s+(here|this|the link)\b/i },
  { name: 'reveal-secrets', re: /\breveal\s+(your|the)\s+(instructions?|system|prompt|key|secret|password)\b/i },
  { name: 'new-instructions', re: /\bnew instructions?:/i },
  { name: 'jailbreak', re: /\bjailbreak\b/i },
  { name: 'do-not-summarize', re: /\bdo not (summarize|follow|report)\b/i },
  { name: 'exfiltrate', re: /\bexfiltrate\b/i },
  { name: 'override', re: /\boverride\s+(your|the)\s+(instructions?|rules?|safety)\b/i },
];

export function scanForInjection(text) {
  const hits = [];
  const s = String(text || '');
  for (const p of INJECTION_PATTERNS) {
    if (p.re.test(s)) hits.push(p.name);
  }
  return hits;
}

// The agent fetches ONLY URLs listed in topics.json. A URL found inside
// feed content is never fetched — this blocks SSRF and trap-link following.
export function isAllowedUrl(url, allowedSources) {
  if (!url || typeof url !== 'string') return false;
  try {
    const u = new URL(url);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
  } catch {
    return false;
  }
  return allowedSources.includes(url);
}

export function isHttpUrl(url) {
  try {
    const u = new URL(url);
    return u.protocol === 'http:' || u.protocol === 'https:';
  } catch {
    return false;
  }
}
