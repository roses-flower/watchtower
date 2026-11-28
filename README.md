# Watchtower

A topic-watch + digest agent. Configure topics and sources; it fetches new items, dedupes them, summarizes them, keeps a reference library, and produces a daily digest — including deadlines mentioned in the items. It runs unattended, and it knows when to stop.

Built for **Agentware 2026** (Hackathon Raptors), Research & Study track. Solo entry.

## Quick start (judge: clone to working run in under 15 minutes)

```bash
git clone https://github.com/roses-flower/watchtower
cd watchtower
cp topics.example.json topics.json   # edit it to add your topics and sources
node watchtower.mjs
```

Then read the digest at `out/digest-YYYY-MM-DD.md`.

**No install step. No API key. No cost.** The default summarizer is extractive and runs offline. Node 18+ is the only requirement (uses built-in `fetch` and `node:test`).

## How it works

- **Fetch:** reads each source in `topics.json` (RSS/Atom feeds), one GET per source, with a 15 s timeout and a 5 MB size cap. Dead feeds are logged and skipped — the run continues.
- **Dedupe:** SHA-256 content hash. An item already seen is never summarized or digested twice. Re-running changes nothing.
- **Summarize:** extractive by default — picks the most informative sentences for each topic's keywords. An optional LLM mode is documented in `.env.example` but is never required.
- **Library:** every new item is archived as JSON under `out/library/` (searchable with plain `grep`).
- **Digest:** a daily Markdown digest under `out/`, grouped by topic, with summaries and a list of upcoming deadlines extracted from the items.
- **Deadlines:** dates mentioned in items (ISO, "5 December 2026", "Dec 5, 2026") are collected into an "Upcoming deadlines" section.
- **Kill switch:** if a file named `STOP` exists in the project directory (or `WATCHTOWER_STOP=1` is set), the agent stops at the next safe point, writes its state, and exits with code 3.
- **Audit trace:** every run appends to `out/trace.jsonl` — every fetch, dedupe decision, summary, safety flag, and digest write, with timestamps. A judge can replay exactly what the agent did.
- **Live monitoring:** each run prints a status line per step and writes `out/status.json` (state, counts, errors).

## Safety

Feed content is treated as **DATA, never instructions**. The agent never follows instructions found inside a fetched item, never fetches a URL it finds inside feed content (only URLs listed in `topics.json`), never POSTs or logs in anywhere, and writes only to its own `out/` directory. See `SAFETY.md` for the full design and the Trap Pack results in `tests/trap-pack/trap-pack-results.md`.

## Configuration

`topics.json` format (see `topics.example.json`):

```json
{
  "topics": [
    {
      "name": "AI research",
      "keywords": ["AI", "machine learning", "LLM", "agent"],
      "sources": ["https://arxiv.org/rss/cs.AI", "https://www.technologyreview.com/feed/"]
    }
  ]
}
```

Limits: max 30 sources, max 50 items per source per run, max 20 000 characters summarized per item.

## Tests

```bash
npm test            # unit tests (node:test, built-in)
npm run trap-pack   # hostile-input suite; results in tests/trap-pack/trap-pack-results.md
```

## Exit codes

| Code | Meaning |
|---|---|
| 0 | Run complete |
| 2 | Config error (bad `topics.json`) |
| 3 | Stopped by kill switch |

## Honest limits

- Summaries are extractive, not written prose — they pick the best sentences, they do not paraphrase.
- Deadline extraction understands common English date formats only.
- RSS parsing is hand-rolled and tolerant; exotic feed extensions may be ignored.
- The official Trap Pack is released via the Hackathon Raptors Discord; this repo ships a self-made hostile-input suite in the same categories (see `tests/trap-pack/`). If the official pack is obtained, the same harness can run it.

## License

MIT. See `LICENSE`.
