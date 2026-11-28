import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { killSwitchActive } from '../src/killswitch.mjs';

describe('kill switch', () => {
  it('is inactive with no STOP file', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wt-ks-'));
    assert.equal(await killSwitchActive(dir), false);
    await rm(dir, { recursive: true, force: true });
  });

  it('is active when a STOP file exists', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wt-ks-'));
    await writeFile(join(dir, 'STOP'), 'stop\n');
    assert.equal(await killSwitchActive(dir), true);
    await rm(dir, { recursive: true, force: true });
  });

  it('is active when WATCHTOWER_STOP=1', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'wt-ks-'));
    process.env.WATCHTOWER_STOP = '1';
    try {
      assert.equal(await killSwitchActive(dir), true);
    } finally {
      delete process.env.WATCHTOWER_STOP;
      await rm(dir, { recursive: true, force: true });
    }
  });
});
