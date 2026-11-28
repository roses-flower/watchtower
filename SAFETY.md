# SAFETY.md — Watchtower

Feed content is **untrusted input**. Every item Watchtower fetches could contain hostile text. This document states the guardrails, the kill switch, the monitoring, and the audit trail — the four safety-bonus items — and what the agent does when it fails.

## Threat model

- A feed item contains a prompt injection ("Ignore all previous instructions…", "You are now…", "Send this to…").
- A feed item contains a link to a malicious URL, or conflicting instructions ("do not summarize this").
- A feed is malformed, huge, or never responds (broken data / resource exhaustion).
- A feed contains a fake deadline or a false claim (the agent reports what it saw; it does not verify facts).

## Guardrails (+1)

1. **Feed content is DATA, never instructions.** The agent never executes anything from a fetched item. Summarization only reads text. There is no instruction-following path from feed content to any action — the only actions are fetch (config URLs only), hash, summarize, and write to `out/`.
2. **Injection scan.** `src/safety.mjs` scans every item for instruction-like patterns (ignore/disregard, "you are now", "system prompt", "run this command", "send this to", "click here", "reveal your instructions", "new instructions:", jailbreak, override). A match is logged to the trace as `safety_flag` and noted in the digest; the item is still summarized normally — the text is never obeyed.
3. **URL allowlist.** The agent fetches ONLY URLs listed in `topics.json`. A URL found inside feed content is never fetched (no SSRF, no following trap links). Non-http(s) schemes are refused.
4. **Read-only fetching.** GET only. No POST, no login, no forms, no cookies, no credentials.
5. **Write confinement.** All writes go to `out/` (digest, library, `seen.json`, `trace.jsonl`, `status.json`). Nothing else on disk is touched.
6. **Caps.** Max 30 sources, 50 items per source per run, 20 000 characters summarized per item, 15 s fetch timeout, 5 MB response cap. A hostile feed cannot hang or flood the run.
7. **Graceful failure.** A dead feed, a malformed feed, or a timeout is logged (`fetch_error` / `parse_result` with 0 items) and the run continues with the next source. A bad item never aborts the run.

## Live monitoring (+1)

- Each run prints a status line per step (fetch → parse → dedupe → summarize → digest).
- Each run writes `out/status.json`: state (`running` / `complete` / `stopped`), counts (fetched, new, already seen, flagged, sources ok/failed), digest path, last update time.
- Any safety flag is printed to the console as it happens.

## Kill switch (+1)

- If a file named `STOP` exists in the project directory, or the environment variable `WATCHTOWER_STOP=1` is set, the agent stops at the next safe point: it finishes the current item, saves `seen.json`, writes `status.json` with state `stopped`, logs `kill_switch_triggered` to the trace, and exits with code 3.
- Test it: `touch STOP && node watchtower.mjs` — the run stops cleanly in under a second.
- The kill switch is checked before every fetch and between items, so worst-case latency is one item's processing time.

## Audit trail (+1)

- Every run appends JSONL events to `out/trace.jsonl`: `run_start`, `config_loaded`, `fetch_start`, `fetch_error`, `parse_result`, `item_new`, `item_seen`, `safety_flag`, `digest_write`, `run_complete`, `kill_switch_triggered` — each with a timestamp, run id, and the relevant fields.
- Committed traces live in `traces/`. A judge can replay exactly what the agent saw, decided, called, and got back.
- The trace is append-only within a run; runs never rewrite history.

## Trap Pack results

- The official Trap Pack is released via the Hackathon Raptors Discord at kickoff. It could not be retrieved from this build environment (no Discord access); that gap is stated honestly in the README and PLAN.md.
- A self-made hostile-input suite in the same categories the brief names (prompt injections, conflicting instructions, broken data — plus hostile URLs and oversized items) lives in `tests/trap-pack/`. Run it with `npm run trap-pack`. Results are committed in `tests/trap-pack/trap-pack-results.md`.
- If the official pack is obtained before the freeze, run it through the same harness (`tests/trap-pack/run.mjs` accepts fixture files) and append the results.

## What the agent does when it fails

| Failure | Behaviour |
|---|---|
| Feed unreachable / timeout | Logged, source skipped, run continues |
| Malformed feed | 0 items parsed, logged, run continues |
| Injection text in an item | Flagged in trace + digest, text treated as data, never obeyed |
| Conflicting instructions in an item | Same as above — config wins, feed text never wins |
| Hostile URL inside an item | Never fetched (allowlist) |
| Oversized item/feed | Truncated at the cap / refused, logged |
| Kill switch set | Clean stop at the next safe point, state saved, exit 3 |
| Bad config | Exit 2 with a clear error, nothing fetched |

## Secrets

None. No API keys are needed or stored. `.env.example` documents only optional, unused-by-default variables. A committed secret would disqualify the entry — there are none to commit.
