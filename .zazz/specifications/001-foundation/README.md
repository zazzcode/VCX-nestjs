# Scaffolding — Deliverable Specification

**Worktree / branch:** `phase-1-foundation`
**Feature:** VCX, the deliberately vulnerable NestJS lab
**Milestone:** M1 — Running skeleton
**Deliverable:** Step 1, the scaffolding
**Project Owner:** @zazzcode
**Deliverable Owner:** @zazzcode
**Delivery topology:** single-deliverable branch
**Review artifact:** one PR for this specification
**Approved review shape:** one PR
**Decomposition rationale:** one PR, because nothing in it can be reviewed on its own: a library is only proven by the service that uses it, a service only by the gateway that composes it. Sibling PRs and a stack were rejected for the same reason. The result is a large diff, and the PR body groups it by area so that each area can be reviewed separately
**Integration branch:** `main`
**Merge policy:** PR review required — agents commit and push the feature branch only. The Project Owner merges
**Drafted:** 2026-11-26
**Shared run log:** `.zazz/ephemeral/001-foundation-run-log.md` (local only, ignored by Git)
**Execution tracking:** local run log only. `AGENTS.md` records that the repository has no work tracker
**Implementation coordination:** Lead Agent working alone. The four services are Step 2, one sub-agent each, after this PR lands
**Companion skills for implementation:** N/A

**Greenlight.** The Project Owner asked for the scaffolding in the session that produced the [handoff](05-completion-and-prompt.md#11-run-log-protocol) and then asked for this session to run unattended and resolve gaps on its own. That request is the approval to implement once this specification is pushed, and the pull request says so.

---

## 0. Capability

The repository skeleton. A pnpm workspace in which the four NestJS 12 applications start, each with its own store loaded with fake data, the gateway composes the three subgraphs and answers a query whose fields come from all three, and everything stops without leaving a database process or a temporary directory behind. The shared libraries, the three test suites, the ground-truth scripts, the launcher, the Postman collection and the CI workflow exist and have been run. **No scenario is added**: the catalogue is empty and the functional baseline audits clean, which is what makes every later advisory attributable to a pin.

---

## Contents

| File | Sections | What it holds |
| --- | --- | --- |
| [01-reading-and-scope.md](01-reading-and-scope.md) | 1, 2, 3 | Required reading, invariants, scope |
| [02-decisions-and-rules.md](02-decisions-and-rules.md) | 4, 5 | Decisions, agent implementation rules |
| [03-criteria-and-tests.md](03-criteria-and-tests.md) | 6, 7 | Acceptance criteria, test strategy |
| [04-execution-sequence.md](04-execution-sequence.md) | 8 | The TDD entry point and the execution sequence |
| [05-completion-and-prompt.md](05-completion-and-prompt.md) | 9, 10, 11, 12 | Definition of done, open questions, run log protocol, agent implementation prompt |
| [06-change-log.md](06-change-log.md) | 13 | The implementation and review change log, whole |
