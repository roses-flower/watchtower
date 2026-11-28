import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { summarize, cleanText, splitSentences } from '../src/summarize.mjs';

describe('summarizer', () => {
  it('picks keyword sentences first', () => {
    const text = 'The weather was mild today. A new AI agent framework shipped with autonomous planning. '
      + 'Local sports results were mixed. The framework runs unattended and keeps an audit trail.';
    const out = summarize(text, ['AI', 'agent', 'framework'], 2);
    assert.match(out, /AI agent framework/);
    assert.match(out, /audit trail/);
  });

  it('returns the whole text when it is short', () => {
    assert.equal(summarize('One short sentence.', [], 2), 'One short sentence.');
  });

  it('returns empty for empty input', () => {
    assert.equal(summarize('', [], 2), '');
    assert.equal(summarize('   ', [], 2), '');
  });

  it('keeps sentences in original order', () => {
    const text = 'Zebra facts are rare. Apple pie is tasty. Mango season starts soon. Banana bread rises fast.';
    const out = summarize(text, ['mango'], 2);
    // Mango (keyword) is picked, and Zebra (position bonus) is picked;
    // both must appear in their original order, not score order.
    assert.ok(out.includes('Zebra facts are rare.'));
    assert.ok(out.includes('Mango season starts soon.'));
    assert.ok(out.indexOf('Zebra') < out.indexOf('Mango'));
  });

  it('cleanText caps length and strips tags', () => {
    const long = '<p>' + 'word '.repeat(10000) + '</p>';
    assert.ok(cleanText(long).length <= 20000);
    assert.ok(!cleanText(long).includes('<p>'));
  });

  it('splits sentences on punctuation', () => {
    assert.equal(splitSentences('One. Two! Three? Four.').length, 4);
  });
});
