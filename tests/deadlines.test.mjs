import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { extractDeadlines } from '../src/deadlines.mjs';

const NOW = new Date('2026-11-28T00:00:00Z');

describe('deadline extraction', () => {
  it('parses ISO dates', () => {
    const out = extractDeadlines('Submissions close on 2026-12-01. Apply now.', NOW);
    assert.equal(out.length, 1);
    assert.equal(out[0].date, '2026-12-01');
  });

  it('parses "5 December 2026" and "December 5, 2026"', () => {
    const a = extractDeadlines('The deadline is 5 December 2026 for all teams.', NOW);
    const b = extractDeadlines('The deadline is December 5, 2026 for all teams.', NOW);
    assert.equal(a[0].date, '2026-12-05');
    assert.equal(b[0].date, '2026-12-05');
  });

  it('parses short month forms', () => {
    const out = extractDeadlines('Winners announced 11 Dec 2026.', NOW);
    assert.equal(out[0].date, '2026-12-11');
  });

  it('drops past dates', () => {
    const out = extractDeadlines('The event was on 2026-11-01 and ended.', NOW);
    assert.equal(out.length, 0);
  });

  it('deduplicates the same date', () => {
    const out = extractDeadlines('Due 2026-12-01. Really, due 2026-12-01.', NOW);
    assert.equal(out.length, 1);
  });

  it('rejects impossible dates', () => {
    const out = extractDeadlines('Meeting on 2026-02-30, please attend.', NOW);
    assert.equal(out.length, 0);
  });

  it('returns context around the date', () => {
    const out = extractDeadlines('Register now. Submissions close on 2026-12-01, do not miss it.', NOW);
    assert.match(out[0].context, /Submissions close/);
  });
});
