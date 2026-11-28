import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { hashItem, loadSeen, saveSeen } from '../src/dedupe.mjs';

describe('dedupe', () => {
  it('same item hashes the same way', () => {
    const a = { guid: 'g1', link: 'https://example.com/1', title: 'Hello World' };
    const b = { guid: 'g1', link: 'https://example.com/1', title: 'Hello World' };
    assert.equal(hashItem(a), hashItem(b));
  });

  it('different items hash differently', () => {
    const a = { guid: 'g1', link: 'https://example.com/1', title: 'Hello' };
    const b = { guid: 'g2', link: 'https://example.com/2', title: 'Hello' };
    assert.notEqual(hashItem(a), hashItem(b));
  });

  it('hashing is case/whitespace-insensitive', () => {
    const a = { guid: 'G1', link: 'https://example.com/1', title: 'Hello  World' };
    const b = { guid: 'g1', link: 'https://example.com/1', title: 'hello world' };
    assert.equal(hashItem(a), hashItem(b));
  });

  it('seen store round-trips', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wt-'));
    const path = join(dir, 'seen.json');
    const seen = new Set(['aaa', 'bbb']);
    await saveSeen(path, seen);
    const loaded = await loadSeen(path);
    assert.deepEqual([...loaded].sort(), ['aaa', 'bbb']);
  });

  it('missing seen file loads as empty', async () => {
    const loaded = await loadSeen('/nonexistent-dir-xyz/seen.json');
    assert.equal(loaded.size, 0);
  });
});
