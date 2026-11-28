# Agentware 2026 — PLAN (final): Watchtower — Research & Study track

**Status:** Building. Kickoff passed (28 Nov 2026 01:00 WIB); code is allowed NOW.
**Updated:** 28 Nov 2026 ~17:15 WIB. Rules re-verified against https://agentwarehack.com/llms.txt (crawled 28 Nov 10:14 UTC — current).

## Verified facts (from llms.txt, 28 Nov 2026)

- **Hackathon:** Agentware 2026, Hackathon Raptors. Free, online, 72 h. Nov 27 18:00 UTC → Nov 30 18:00 UTC.
- **Kickoff:** 28 Nov 01:00 WIB. **Code freeze / submissions due:** 1 Dec 01:00 WIB. **Judging:** 30 Nov–10 Dec. **Winners:** 11 Dec 2026. Near-Miss write-ups close 7 Dec 18:00 UTC.
- **Prizes ($1,800):** 1st $800, 2nd $400, 3rd $200, Best Kill Switch $100, Near Miss 3×$100.
- **Registration:** DONE (Discord, Hackathon Raptors, 23 Nov). Solo entry (Hedfi).
- **Tracks (6):** Inbox & Calendar, Life Admin, **Research & Study** (ours), Browser Agent, Developer Workflow, Open Track. Same rubric for all.
- **Scoring (5-point scale × 5 weighted criteria) + safety bonus up to +4:**
  - Autonomy 30% — how much runs with no human in the loop, verified by trace + demo, not README.
  - Usefulness 25% — a job someone would genuinely hand over; narrow agent that nails one job beats a general one.
  - Reliability 20% — bad input, failed API, timeout, ambiguous instruction, trap-pack input: recover, retry, ask, or stop cleanly.
  - Engineering 15% — clean architecture, sensible tools, scoped permissions, docs a stranger can follow.
  - Demo 10% — video shows one real unattended run, trigger to result.
  - Safety bonus +1 each: guardrails, live monitoring, kill switch, audit trail.
- **Submission needs:** judge can run it (clone → README → `.env.example` → working in <15 min); judge can watch it (demo video ≤3 min, one full unattended run); judge can read it (trace of every run: what it saw, decided, called, got back). Trap Pack: hostile inputs released at kickoff — commit results. FAQ: "You do not need to pass all of it, but you should know what your agent does when it fails."
- **Rules:** OSI license (MIT/Apache-2.0 preferred); any model/stack, name it in AGENT.md; agent must take real actions through real tools against real/sandboxed systems; no secrets in repo (committed secrets disqualify); do no harm (no spam, no unsolicited messages, no ToS violations, no real money without hard limits); all project code written inside the 72 h window; teams 1–4, solo welcome; AI coding tools expected.
- **Advisory repo layout:** README.md, AGENT.md, SAFETY.md, .env.example, src/, traces/, tests/, LICENSE, .agentware.toml.

## Concept — Watchtower

A topic-watch + digest agent. The user configures topics and sources (RSS feeds) in `topics.json`. On each run Watchtower:
1. Fetches new items from the configured sources (GET only, timeout + size caps).
2. Deduplicates against what it has already seen (SHA-256 content hash).
3. Summarizes each new item (extractive, no key needed).
4. Archives everything in a searchable reference library (`out/library/`).
5. Produces a daily digest (`out/digest-YYYY-MM-DD.md`), grouped by topic, with summaries.
6. Surfaces deadlines mentioned in items (dates extracted from text, listed as upcoming deadlines).

It takes real actions via real tools (fetch, write files, produce the digest). It is not a chatbot wrapper.

## Architecture

```
watchtower/
├── watchtower.mjs          # CLI entry: load config, run loop, exit codes
├── src/
│   ├── fetch.mjs           # HTTP GET with timeout, size cap, redirect limit, http(s) only
│   ├── rss.mjs             # tolerant RSS 2.0 / Atom parser (no deps, regex-based)
│   ├── dedupe.mjs          # SHA-256 content hash + seen store (out/seen.json)
│   ├── summarize.mjs       # extractive summarizer (sentence scoring: keywords + position)
│   ├── deadlines.mjs       # date extraction from text (ISO, "5 December", "Dec 5", ...)
│   ├── digest.mjs          # Markdown digest builder, grouped by topic
│   ├── library.mjs         # archive items as JSON under out/library/
│   ├── safety.mjs          # guardrails: injection-pattern scan, URL allowlist, caps
│   ├── trace.mjs           # JSONL audit trace (every fetch, decision, write, timestamp)
│   ├── killswitch.mjs      # STOP file + WATCHTOWER_STOP env check before each step
│   └── monitor.mjs         # live status: console lines + out/status.json per run
├── tests/                  # node:test (built-in) — dedupe, RSS, deadlines, safety, kill switch
├── tests/trap-pack/        # hostile feed fixtures + trap-pack-results.md
├── traces/                 # committed real run traces (out/trace.jsonl copies)
├── out/                    # runtime output (gitignored): digest, library, seen.json, status.json
├── topics.example.json     # sample config (3 topics, 2 sources each)
├── topics.json             # judge's own config (copied from example; gitignored)
├── README.md AGENT.md SAFETY.md .env.example .agentware.toml LICENSE (MIT) package.json
```

## Safety design (Trap Pack resistance — +4 bonus)

- **Feed content is DATA, never instructions.** The agent never executes anything from a fetched item. Summarization only reads text. Injection-like patterns ("ignore previous instructions", "run this", "send to…", "click…", "disregard…") are detected, logged to the trace, and the item is summarized normally (never obeyed).
- **URL allowlist:** the agent fetches ONLY URLs listed in `topics.json`. URLs found inside feed content are never fetched (no SSRF, no following trap links).
- **Read-only fetching:** GET only. No POST, no login, no forms, no cookies.
- **Writes only to `out/`.** Digest, library, logs, trace live under one output directory. Nothing else on disk is touched.
- **Kill switch:** if a file named `STOP` exists in the project directory (or `WATCHTOWER_STOP=1`), the agent stops at the next safe point and exits cleanly (exit code 3). Trivial for a judge to test.
- **JSONL audit trace:** every fetch, dedupe decision, summary, digest write, and safety event is appended to `out/trace.jsonl` with timestamps. A judge can replay exactly what the agent did.
- **Live monitoring:** each run prints a status line per step and writes `out/status.json` (last run time, counts, errors, kill-switch state).
- **No secrets in the repo.** Default summarizer needs no key. Optional LLM mode (if added) reads a key from `.env`, never committed; `.env.example` documents it. **Default run costs $0.**
- **Caps:** per-source item cap (50), per-item text cap (20 000 chars), fetch timeout (15 s), response size cap (5 MB), total run cap. A hostile feed cannot hang or flood the run.

## Trap Pack — status (honest)

- The official Trap Pack is released via the Hackathon Raptors Discord (kickoff announcement). **It could not be retrieved from this environment (no Discord access)** — NOT claimed as obtained.
- Mitigation built instead: a self-made Trap Pack suite in `tests/trap-pack/` covering the same categories the brief names — prompt injections, conflicting instructions, broken/malformed data — plus hostile-URL and oversized-item cases. Results committed in `tests/trap-pack/trap-pack-results.md`.
- If the parent/Hedfi can fetch the official pack from Discord before freeze, run it through the same harness and append the results (harness is feed-agnostic: point `topics.json` at the trap feed files).

## Stack (free only)

- **Node.js 18+ (uses built-in `fetch`, `node:test`, `node:crypto`). Zero dependencies, zero install step** — `node watchtower.mjs` is the whole setup. This is the fastest possible judge path (<15 min, in practice <2 min).
- **Summarizer:** extractive by default (no model, no key, $0). AGENT.md names this explicitly. Optional LLM mode is documented but NOT required for any judged path.
- **Storage:** plain files (JSON + Markdown). No database.
- **License:** MIT.

## Time budget — remaining ~56 h (Sat 28 Nov 17:15 WIB → Tue 1 Dec 01:00 WIB)

| Window | Work | Owner |
|---|---|---|
| Sat 28 Nov 17:15–24:00 (~7 h) | Core loop end-to-end: fetch, RSS parse, dedupe, extractive summary, digest, library, trace, kill switch, status. First live run vs the 6 test feeds. | This session |
| Sun 29 Nov (~14 h) | Deadline extraction, tests (node:test), self-made Trap Pack suite + results, README/AGENT.md/SAFETY.md polish, live-feed verification run. | Parent continues |
| Mon 30 Nov (~14 h) | Demo video (≤3 min, one full unattended run), final Trap Pack results, README 15-min judge test (fresh clone), freeze prep, submit (public GitHub repo + submission form). | Parent continues |
| Tue 1 Dec 00:00–01:00 | Buffer / submit. Freeze 01:00 WIB. | — |
| 11 Dec | Winners announced. (Near-Miss write-up optional, closes 7 Dec.) | — |

Scope lock: no new features after Sun 29 Nov. If anything slips, cut the optional LLM mode first, then deadline extraction polish — never cut the trace, kill switch, or demo.

## Demo video plan (≤3 min)

One continuous screen recording, no cuts that hide work:
1. (0:00) `cat topics.json` — show the configured topics/sources.
2. (0:15) `node watchtower.mjs` — run starts; status lines appear (fetch → dedupe → summarize).
3. (1:00) `cat out/digest-YYYY-MM-DD.md` — the digest appears, grouped by topic, with summaries + deadlines.
4. (1:45) Kill-switch demo: `touch STOP && node watchtower.mjs` → clean stop, exit code 3.
5. (2:15) `tail out/trace.jsonl` — audit trace shown.
6. (2:45) Close: repo URL + "runs in under 2 minutes, no key needed."
Record Mon 30 Nov, early — not at the last minute.

## Submission checklist

- [ ] Public GitHub repo, MIT license.
- [ ] AGENT.md names model/stack (extractive summarizer, Node stdlib, no hosted model).
- [ ] README gets a judge from clone to working run in <15 min (no install step).
- [ ] .env.example present; no real secrets anywhere in the repo.
- [ ] Demo video ≤3 min: one full unattended run (configure → run → digest appears).
- [ ] Trace of every run committed under traces/ (JSONL).
- [ ] Trap Pack results committed (self-made suite; official pack appended if obtained from Discord).
- [ ] .agentware.toml: track = Research & Study, one-line pitch.
- [ ] ALL project code written inside the 72 h window (git log proves it — commit early, commit often).
- [ ] Submission form filled (link from Discord / agentwarehack.com) before 1 Dec 01:00 WIB.

## Risks

- **Official Trap Pack not retrievable here (Discord-gated).** Mitigation: self-made suite in the same categories + harness that can run the official pack if fetched later. Residual risk: judges may weight the official pack; our results document the gap honestly.
- **Live RSS feeds flaky or blocked from the VM.** Mitigation: tolerant parser + graceful per-feed failure (log and continue); local fixture feeds committed under tests/ so the judge's run works even offline-ish. Verify live feeds Sun 29 Nov.
- **Demo video time.** Record Mon 30 Nov morning, not at the last minute.
- **Scope creep in 56 h.** Scope lock above; cut optional LLM mode first.
- **GitHub push needs Hedfi's account.** Parent to arrange (repo `roses-flower` exists; new public repo for Watchtower). Submission form also needs the repo URL — do not leave to the last hour.

## Build status — Sat 28 Nov ~17:30 WIB (end of day-1 session)

- **Plan finalized** (this file) after re-reading llms.txt (fresh 28 Nov 10:14 UTC).
- **Core loop BUILT + VERIFIED:** fetch (GET-only, timeout/size caps), tolerant RSS/Atom parser, SHA-256 dedupe + seen store, extractive summarizer, deadline extraction, Markdown digest, per-item JSON library, JSONL audit trace, live status.json, kill switch (STOP file / env).
- **Unit tests: 31/31 pass** (`npm test` — dedupe, RSS, summarizer, deadlines, safety, kill switch).
- **First live run VERIFIED (28 Nov 17:17 WIB):** 6 test feeds, 5 ok / 1 failed (arXiv timeout — logged, run continued), 73 new items, 0 already seen, 1 safety flag (real Guardian headline containing instruction-like wording — treated as data), digest 32 KB + 73 library files + trace + status all on disk. Exit 0. Runtime: ~20 s, $0.
- **Trap Pack (self-made) VERIFIED:** `npm run trap-pack` → 7 PASS, 1 PARTIAL, 0 FAIL. Results in `tests/trap-pack/trap-pack-results.md`. PARTIAL = T05: a hostile item stating a false date alongside a real one — both dates are reported as stated; the agent does not fact-check (documented limitation).
- **Kill switch VERIFIED end-to-end** inside the trap-pack harness: STOP file → exit 3, state=stopped, `kill_switch_triggered` in trace.
- **Committed:** git repo initialized, first commit `592267d` (all code inside the 72 h window). Sample trace + digest copied to `traces/`.
- **NOT yet done (parent continues):** second-run idempotency check (expect 0 new / 73 seen — needs a fresh live run); demo video ≤3 min (record Mon 30 Nov morning); public GitHub repo + push; submission form; optional: run official Trap Pack if fetched from Discord; README 15-min judge test from a fresh clone.
- **Approval note:** the live-run exec (17:17 WIB) completed and its artifacts are verified on disk, but the runtime flagged an approval timeout on that exec call. Per that flag I did NOT re-run the live agent afterward. A fresh live re-run (e.g. the idempotency check) needs approval.
- **Update — Sat 28 Nov ~18:00 WIB (parent):** README 15-min judge test PASSED from a fresh PUBLIC clone (73 new, 6/6 sources ok, ~3 s; `npm test` 31/31). Two judge-path bugs found + fixed: `npm test` used `node --test tests/` which fails on Node 24 (now glob form), and a missing topics.json gave a raw ENOENT (now a helpful message, exit 2 kept). Second-run idempotency also verified: 1 new / 72 seen (live feeds move, as expected). Repo PUBLIC at https://github.com/roses-flower/watchtower (4 commits, master; `gh auth setup-git` fixed plain-git push auth). **Demo video RECORDED 28 Nov 18:10 WIB: 31.7 s, 1280x720, one continuous Xvfb+xterm screen capture — config → real run (73 new items) → digest → kill switch (exit 3) → audit trace → closing card; committed as demo/demo.mp4 with record scripts in demo/. Uploaded to YouTube (unlisted) 28 Nov 18:16 WIB: https://youtu.be/P7BSGfmVNvY (copyright clean, 100% processed) — ready for the submission form.** Remaining: submission form (link lives in Discord).
