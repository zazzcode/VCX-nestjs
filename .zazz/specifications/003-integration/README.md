# Integration — Deliverable Specification

**Worktree / branch:** `vuln-nestjs-wt/integration` / `phase-3-integration`
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** the lab built, Steps 1 to 5 of the implementation plan
**Deliverable:** Step 3, integration: the lab as four processes, proven end to end
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-28
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** one pull request, because its parts prove one thing — that the four services work as one lab: the catalogue completed with the gateway's entries, the half of GQL-007 that lives in the subgraphs, the end-to-end suite and one more ground-truth check. The documentation pass over `docs/vulnerabilities/` is a sibling branch with its own pull request, because twenty modules of prose and four test files are not reviewed with the same eyes (D-8). A stack was rejected: nothing in the documentation depends on a commit of this branch after the second.
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges, after #7 and #6
**Run log:** `.zazz/ephemeral/003-integration-run-log.md` in the worktree (ignored by Git) · **Execution tracking:** none. The pull request is the record
**Implementation coordination:** the Lead Agent, with one Contributor Agent for the end-to-end suite and one documentation agent on the sibling branch · **Companion skills:** `pr-builder`, `pr-review`, `doc-check`
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** The Project Owner's instruction of 2026-11-28 — to continue from the handoff and complete the implementation, testing and documentation of VCX, committing at reasonable checkpoints — is the approval to implement this step as [the plan's section 4](../../project/implementation-plan.md#4-step-3--integration) and [the gateway contract's section 6](../../project/services/gateway.md#6-api-tests) define it. The instruction did not settle one question, D-2: which subgraph keeps the flaw. It is taken as the invariants require, and put to the Project Owner in the pull request.

**The base of the branch.** Cut from a local merge of the tips of #6 (`e5db3dd`) and #7 (`9992636`), commit `abead16`, not from `main`: this step cannot start from a `main` that lacks the gateway, the two branches do not conflict, and their merge is the tree `main` holds once both are merged. Until they are, the pull request's diff shows their files too. It goes on showing one sibling's after they are merged — their two tips are both merge bases of this branch and of `main`, and Git picks one — until `main` is merged into this branch, which the Lead Agent does before anything else happens on it. The scope of this step is checked from `abead16` until that merge, and from `main` after it (section 5).

---

## 0. Capability

Completes the lab as one application. The catalogue registers all 77 scenarios of the code, the gateway's thirteen last. Each real subgraph plays its part in GQL-007: accounts and notifications keep answering their federation queries to any caller, which is the flaw, and trading answers its own only to the gateway, which is the protected counterpart the running lab lacked. The end-to-end suite proves, against the real services and no stand-in, the thirteen scenarios of the gateway with their counterparts, the three scenarios of request forgery whose request reaches a sibling service, and what the gateway answers when a service behind it is gone. `pnpm scenario:check` also fails when a scenario has no request in the Postman collections. **No flaw is fixed, and none is added.**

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
