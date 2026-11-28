// fetch.mjs — HTTP GET only, with timeout, size cap and redirect limit.
// Watchtower never POSTs, never logs in, never sends cookies.
// Only http(s) URLs are allowed; anything else is refused before any request.

export const DEFAULT_TIMEOUT_MS = 15_000;
export const DEFAULT_MAX_BYTES = 5_000_000;

export async function fetchText(url, { timeoutMs = DEFAULT_TIMEOUT_MS, maxBytes = DEFAULT_MAX_BYTES } = {}) {
  let parsed;
  try {
    parsed = new URL(url);
  } catch {
    return { ok: false, status: 0, text: '', error: `invalid URL: ${url}` };
  }
  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { ok: false, status: 0, text: '', error: `refused non-http(s) URL: ${parsed.protocol}` };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: 'follow',
      headers: {
        'User-Agent': 'Watchtower/0.1 (+https://agentwarehack.com) topic-watch agent',
        Accept: 'application/rss+xml, application/atom+xml, application/xml, text/xml, */*',
      },
    });
    if (!res.ok) {
      return { ok: false, status: res.status, text: '', error: `HTTP ${res.status}` };
    }
    // Stream with a hard size cap so a hostile feed cannot flood memory.
    const reader = res.body.getReader();
    const chunks = [];
    let total = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.length;
      if (total > maxBytes) {
        try { await reader.cancel(); } catch { /* ignore */ }
        return { ok: false, status: res.status, text: '', error: `response exceeded ${maxBytes} bytes` };
      }
      chunks.push(value);
    }
    const buf = Buffer.concat(chunks);
    return { ok: true, status: res.status, text: buf.toString('utf8'), error: null };
  } catch (err) {
    const reason = err && err.name === 'AbortError' ? 'timeout' : String(err && err.message ? err.message : err);
    return { ok: false, status: 0, text: '', error: reason };
  } finally {
    clearTimeout(timer);
  }
}
