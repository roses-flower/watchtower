// dedupe.mjs — deterministic content-hash dedupe.
// An item already seen is never summarized or digested twice.
// Re-running the agent changes nothing (idempotent runs).

import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { dirname } from 'node:path';

export function hashItem(item) {
  const key = [item.guid || '', item.link || '', item.title || '']
    .join('\n')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();
  return createHash('sha256').update(key, 'utf8').digest('hex');
}

export async function loadSeen(path) {
  try {
    const raw = await readFile(path, 'utf8');
    const data = JSON.parse(raw);
    if (data && Array.isArray(data.hashes)) return new Set(data.hashes);
    return new Set();
  } catch {
    return new Set();
  }
}

export async function saveSeen(path, seen) {
  await mkdir(dirname(path), { recursive: true });
  const payload = { version: 1, updatedAt: new Date().toISOString(), hashes: [...seen].sort() };
  await writeFile(path, JSON.stringify(payload, null, 2) + '\n', 'utf8');
}
