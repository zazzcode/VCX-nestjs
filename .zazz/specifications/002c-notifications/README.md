# The `notifications` service — Deliverable Specification

**Worktree / branch:** `/Users/michael/Dev/zazzcode/vuln-nestjs-wt/notifications` / `phase-2c-notifications`
**Feature:** VCX, the deliberately vulnerable NestJS lab
**Milestone:** M2 — The services
**Deliverable:** Step 2c, the `notifications` service: price alerts, webhook deliveries and announcements
**Project Owner:** @zazzcode
**Deliverable Owner:** @zazzcode
**Delivery topology:** sibling branch. One of four cut from `phase-1-foundation` for Step 2, built in parallel because no service calls another
**Review artifact:** one PR for this specification
**Approved review shape:** one PR
**Decomposition rationale:** one PR, because the service is the unit the [implementation plan](../../project/implementation-plan.md#3-step-2--the-services-in-parallel) reviews: "one sub-agent per service". Its safe operations are reviewed as ordinary code in their own commits, its vulnerable operations as labelled additions in later ones, so that a reviewer can read the two kinds separately without two pull requests. Sibling PRs per scenario family were rejected: every family shares the delivery record, the outbound guard and the fake data, so there is no seam that does not cut through a file
**Integration branch:** `phase-1-foundation` (named by the lead agent, from [OQ-5 of the scaffolding](../001-foundation/05-completion-and-prompt.md#10-open-questions): the four branches of Step 2 are cut from it and their pull requests target it)
**Merge policy:** PR review required. Agents commit and push the feature branch only. The Project Owner merges
**Drafted:** 2026-11-26
**Shared run log:** `.zazz/ephemeral/002c-notifications-run-log.md` (local only, ignored by Git)
**Execution tracking:** local run log only. `AGENTS.md` records that the repository has no work tracker
**Implementation coordination:** Lead Agent delegating one bounded deliverable to a Contributor Agent, which works alone inside this service's directory
**Companion skills for implementation:** N/A

**Greenlight.** The Project Owner approved the service's design on 2026-11-26 ([service specification](../../project/services/notifications.md), status line) and the reduction of its safe routes the same day ([AGENTS.md, invariant 4](../../../AGENTS.md)). The lead agent instructed this session to write this specification, commit it first, open the pull request as a draft and then work to the end, stopping only for a gap in the design or a shared change. That instruction is the approval to implement. What it resolved by default is in [§10](05-completion-and-prompt.md#10-open-questions), for the Project Owner to overrule in the pull request.

---

## 0. Capability

The `notifications` service, complete against its [service specification](../../project/services/notifications.md): four tables in SQLite in memory with the fake data loaded at every start, the outbound guard, 22 safe operations and 9 vulnerable ones carrying 10 scenarios, each scenario with a test that sends one payload to the vulnerable operation and to each protected counterpart, one Postman request per scenario, one documentation module per scenario, and the three dependency pins the service carries (`node-fetch` 2.6.6, `ejs` 3.1.6, `dot-prop` 4.1.0), each reached by a test. It is started, tested and stopped on its own: no other service runs, and after it stops no listener and no temporary directory of its tests remains.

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
