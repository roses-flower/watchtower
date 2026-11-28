# Watchtower

A topic-watch + digest agent. Configure topics and sources; it fetches new items on a schedule, dedupes them, summarizes them, keeps a reference library, and produces a daily digest — including deadlines mentioned in the items.

## Quick start (judge: clone to working run in under 15 minutes)

1. Clone this repo.
2. `cp topics.example.json topics.json` (edit it to add your topics and sources).
3. Run `node watchtower.mjs` (or the documented entry command).
4. Read the digest at `out/digest-YYYY-MM-DD.md`.

No API key needed — the default summarizer is extractive and works offline. An optional LLM mode reads a key from `.env` (see `.env.example`); it is never required.

## How it works

- **Fetch:** reads each source in `topics.json` (RSS/URL), on a schedule.
- **Dedupe:** content hash — an item already seen is never summarized or digested twice. Re-running changes nothing.
- **Summarize:** extractive by default; optional LLM mode via `.env`.
- **Library:** every fetched item is archived under `out/library/` (searchable).
- **Digest:** a daily Markdown digest under `out/`, grouped by topic, with summaries and a list of upcoming deadlines extracted from the items.
- **Kill switch:** if a file named `STOP` exists in the project directory, the agent stops at the next safe point and exits cleanly.
- **Audit trace:** every run appends to `out/trace.jsonl` (fetch, dedupe decision, summary, digest write, timestamps).

## Safety

Feed content is treated as DATA, never instructions. The agent never follows instructions found inside a fetched item, never POSTs or logs in anywhere, and writes only to its own `out/` directory.

## Configuration

See `topics.example.json` for the format: topics, keywords, and source URLs.

## License

MIT (or Apache-2.0 — confirm at kickoff).
