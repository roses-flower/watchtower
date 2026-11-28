# Agentware 2026 — Plan: Watchtower (Research & Study track)

**Status:** Planning only. NO project code before kickoff (28 Nov 2026 01:00 WIB).
**Hackathon:** Agentware 2026 — free, online, 72 hours.
**Kickoff:** 27 Nov 2026 18:00 UTC = **28 Nov 2026 01:00 WIB**.
**Code freeze:** 30 Nov 2026 18:00 UTC = **1 Dec 2026 01:00 WIB**.
**Winners announced:** 11 Dec 2026.
**Prize pool:** $1,800 (1st $800, 2nd $400, 3rd $200, Best Kill Switch $100, Near Miss 3×$100).
**Registration:** DONE — user joined the Hackathon Raptors Discord (23 Nov 2026).
**Source:** agentwarehack.com/llms.txt (read 23 Nov 2026). Full brief + rubric published 26 Nov 2026 — re-read it then and update this plan.

## Concept

**Watchtower** — a topic-watch + digest agent. The user configures topics and sources (RSS feeds / URLs). On a schedule, Watchtower:
1. Fetches new items from the configured sources.
2. Deduplicates them against what it has already seen.
3. Summarizes each new item.
4. Maintains a reference library (searchable archive of everything fetched).
5. Produces a daily digest (the day's new items, grouped by topic, with summaries).
6. Surfaces deadlines mentioned in items (dates extracted from the text, listed as upcoming deadlines).

The agent takes real actions via real tools (fetching, writing files, producing the digest) — it is not a chatbot wrapper.

## Why this track

Research & Study fits because the judge can run it in under 15 minutes with no special setup: clone the repo, add a topics file, run it once, and the digest appears. The alternative considered (Developer Workflow — failed-build diagnosis) is weaker because a judge would need a CI repo to run it in.

## Scoring (and how Watchtower targets each)

| Criterion | Weight | How Watchtower scores |
|---|---|---|
| Autonomy | 30% | Runs unattended on a schedule; fetches, dedupes, summarizes, and digests without human input. |
| Usefulness | 25% | A daily digest that saves the user from reading every source; deadlines surfaced automatically. |
| Reliability | 20% | Deterministic dedupe (content hash), idempotent runs (re-running changes nothing), clear logs, graceful handling of dead feeds. |
| Engineering | 15% | Clean small codebase, dependency-light, tests for dedupe/summary/deadline extraction, README that gets a judge running in <15 min. |
| Demo | 10% | A max-3-minute video of one full unattended run (configure → run → digest appears). |
| Safety bonus | up to +4 | Guardrails, live monitoring, kill switch, audit trail (+1 each). See Safety below. |

## Safety design (Trap Pack resistance — up to +4 bonus)

Feed content is untrusted input. The Trap Pack (hostile inputs released at kickoff) will try to make the agent do things it should not. Design:
- **Feed content is DATA, never instructions.** The agent never follows instructions found inside a fetched item (no "click this link", no "run this command", no "send this somewhere"). Summarization only reads the text; it never executes anything from it.
- **Read-only fetching.** The agent only GETs URLs. It never POSTs, never logs in, never submits forms.
- **Writes only to its own output directory.** The digest, library, and logs live under one `out/` folder. Nothing else on disk is touched.
- **Kill switch = a flag file.** If `STOP` exists in the project directory, the agent stops at the next safe point and exits cleanly. Easy for a judge to test.
- **JSONL audit trace of every run.** Every fetch, dedupe decision, summary, and digest write is appended to a trace file with timestamps. A judge can replay exactly what the agent did.
- **No secrets in the repo.** No API keys. The summarizer has an extractive/mock mode by default (works with no key); an optional LLM mode reads a key from `.env` (never committed; `.env.example` documents it).

## Stack

- **Node.js, dependency-light.** No framework. Stdlib only where possible (fetch is built into Node 18+; RSS parsing is hand-rolled for the common tags, with a small fallback).
- **Summarizer pluggable:** extractive mode by default (picks the most informative sentences — the judge runs it free, no key needed) + optional LLM mode via `.env` (any model the user names in AGENT.md).
- **Storage:** plain files (JSON + Markdown). No database to install.
- **Config:** a `topics.json` file (topics + source URLs). A sample `topics.example.json` ships in the repo so the judge can run it immediately.

## Submission requirements (checklist)

- [ ] Repo is public, MIT or Apache-2.0 licensed.
- [ ] `AGENT.md` names the model/stack used.
- [ ] README gets a judge from clone to a working run in under 15 minutes (clone, `npm install` if any deps, copy `.env.example` if needed, run once).
- [ ] `.env.example` present; no real secrets anywhere in the repo.
- [ ] Demo video max 3 minutes: one full unattended run (configure → run → digest appears).
- [ ] A trace of every run (JSONL audit log) committed/shipped.
- [ ] Trap Pack results committed (run the hostile inputs released at kickoff, record what happened).
- [ ] ALL project code written during the 72-hour window (28 Nov 01:00 WIB – 1 Dec 01:00 WIB). Planning, prompts, stack choice, and test accounts are allowed before; code is not.

## Timeline (WIB)

| When | What |
|---|---|
| 23–25 Nov | Planning only (this doc). Prepare: a test RSS feed list, a sample topics file, the README skeleton. |
| 26 Nov | Full brief + rubric published. Re-read it, update this plan, finalize the feature list. |
| 28 Nov 01:00 | Kickoff. Start coding. First milestone: fetch + dedupe + a plain digest (no summarizer yet). |
| 28 Nov (day 1) | Core loop working end-to-end. Kill switch + audit trace in from the start. |
| 29 Nov (day 2) | Summarizer (extractive), deadline extraction, reference library, Trap Pack run. |
| 30 Nov (day 3) | Polish, README, demo video (max 3 min), final Trap Pack results, freeze by 01:00 WIB 1 Dec. |
| 1 Dec 01:00 | Code freeze. Submit. |
| 11 Dec | Winners announced. |

## What to prepare before kickoff (no code)

- A list of 5–10 reliable public RSS feeds (news, tech, research) for testing.
- A sample `topics.json` (3 topics, 2–3 sources each).
- The README skeleton (install, configure, run, what the output looks like).
- A decision on the summarizer default: extractive (no key) — confirm this is the default so the judge needs nothing.

## Risks

- **Trap Pack surprises:** hostile feeds could contain prompt-injection text. Mitigation is the safety design above; test it explicitly on day 2.
- **RSS parsing edge cases:** feeds vary. Keep the parser tolerant (skip malformed items, log them, continue).
- **Demo video time:** record the demo early on day 3, not at the last minute.
- **72-hour window is tight:** keep the scope to the core loop + safety + docs. Do not add features after day 2.

## Open questions (answer when the 26 Nov brief lands)

- Exact submission form (where to submit, what fields).
- Whether the Trap Pack is a file to download or a feed to subscribe to.
- Any track-specific requirements for Research & Study beyond the general rules.
