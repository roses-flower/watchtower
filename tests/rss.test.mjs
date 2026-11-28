import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { parseFeed, stripHtml } from '../src/rss.mjs';

const RSS = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel><title>Test Feed</title>
<item><title><![CDATA[First &amp; Best]]></title><link>https://example.com/1</link>
<description><![CDATA[<p>Alpha story about <b>AI agents</b>.</p>]]></description>
<pubDate>Sat, 28 Nov 2026 10:00:00 GMT</pubDate><guid>g1</guid></item>
<item><title>Second story</title><link>https://example.com/2</link>
<description>Beta story, plain text.</description><pubDate>Sat, 28 Nov 2026 11:00:00 GMT</pubDate></item>
</channel></rss>`;

const ATOM = `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom"><title>Atom Feed</title>
<entry><title>Atom item</title><link href="https://example.com/a1" rel="alternate"/>
<summary>Atom summary text.</summary><updated>2026-11-28T12:00:00Z</updated><id>urn:atom:1</id></entry>
</feed>`;

describe('rss parser', () => {
  it('parses RSS 2.0 items with CDATA and entities', () => {
    const { items, format } = parseFeed(RSS);
    assert.equal(format, 'rss');
    assert.equal(items.length, 2);
    assert.equal(items[0].title, 'First & Best');
    assert.equal(items[0].link, 'https://example.com/1');
    assert.match(items[0].text, /Alpha story about AI agents/);
    assert.equal(items[0].guid, 'g1');
    assert.equal(items[0].published.toISOString().slice(0, 10), '2026-11-28');
    assert.equal(items[1].guid, 'https://example.com/2'); // falls back to link
  });

  it('parses Atom entries', () => {
    const { items, format } = parseFeed(ATOM);
    assert.equal(format, 'atom');
    assert.equal(items.length, 1);
    assert.equal(items[0].title, 'Atom item');
    assert.equal(items[0].link, 'https://example.com/a1');
    assert.equal(items[0].guid, 'urn:atom:1');
  });

  it('malformed XML returns no items instead of throwing', () => {
    assert.deepEqual(parseFeed('<rss><channel><item><title>broken').items, []);
    assert.deepEqual(parseFeed('').items, []);
    assert.deepEqual(parseFeed(null).items, []);
  });

  it('stripHtml decodes entities and removes tags', () => {
    assert.equal(stripHtml('<p>Hello &amp; goodbye</p>'), 'Hello & goodbye');
  });
});
