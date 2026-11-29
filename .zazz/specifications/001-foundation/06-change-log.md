# 001-foundation, part 6 — change log

*Section 13 of the specification's [index](README.md).*

## 13. Implementation And Review Change Log

Accepted steering, QA/UAT findings, PR review feedback, or implementation-discovered
bugs that change the contract must update the affected sections above in place. This
section records the audit trail; the current contract lives in the body of the
specification.

### 2026-11-26 13:10 EST — `accounts` uses the native MongoDB driver, not TypeORM

**Source.** Project Owner steering, during implementation. "Do not use TypeORM with MongoDB, use the native driver. Update specs and plans as required."

**Changed Sections.** [§1.b](01-reading-and-scope.md#1b-feature--milestone-context), [§3 Scope](01-reading-and-scope.md#3-scope), [§D-7](02-decisions-and-rules.md#d-7--fixed-identifiers-reset-recreates-empties-and-reloads), [§D-10](02-decisions-and-rules.md#d-10--the-three-unknowns-are-proven-before-anything-is-built-on-them), the new [§D-15](02-decisions-and-rules.md#d-15--accounts-uses-the-native-mongodb-driver), [AC1](03-criteria-and-tests.md#6-acceptance-criteria), AC4, AC16, [§7](03-criteria-and-tests.md#7-test-strategy), [§8 phase 0.2 and the store skeleton](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence), [§10 OQ-8](05-completion-and-prompt.md#10-open-questions). Outside the specification: the new ADR-011, the data architecture, the project plan, the implementation plan, the architecture's risks, the repository layout, the accounts specification.

**Rationale.** The plan made all three services use TypeORM and carried its MongoDB support as a risk, to be proven first by this step. The Project Owner removed the question before the proof ran. The plan's own fallback was the native driver, so choosing it now costs nothing and removes a possible rewrite of the service's data access in Step 2.

**Summary.** The second of the three unknowns is no longer TypeORM against MongoDB. It is the native `mongodb` driver against `mongodb-memory-server`, which has no fallback. `typeorm` and `@nestjs/typeorm` leave `apps/accounts` and stay in `trading` and `notifications`. Reset in `accounts` recreates collections and indexes instead of synchronizing a schema. A new decision record holds the reasoning, and the documents that said otherwise now point to it.

**Verification Impact.** AC1 gains "no ORM package in `apps/accounts`", checked by the manifest test. AC16(b) is reworded and verified by the same integration file as before. Nothing else changes. TypeORM is still proven by this step, in `trading` and `notifications`, where it stays.

### 2026-11-28 — the build, as merged in pull request #2 (`ae6f102`)

Written from the run log (`.zazz/ephemeral/001-foundation-run-log.md`), `git log` and the pull request's body. Every hash below names a commit (`git cat-file -t`, read on 2026-11-28).

**What the scaffolding as merged differs from this specification in.**

- **The HTTP/1.1 relay** (`c7c45d7`, named a relay in `ab5f79e`). Nothing that curl, Postman, Newman or Burp sends speaks HTTP/2 cleartext, so the launcher opens an HTTP/1.1 door in front of `accounts` (3201) and `trading` (3202) that carries each request to the service unchanged. Planned nowhere above; recorded as [ADR-012](../../architecture/decisions/ADR-012-http1-relay-in-front-of-http2-services.md) in `d4b0910`, which also brought ADR-013 and rewrote the testing strategy's transport sections.
- **The end-to-end suite runs the lab as four real processes, one lab run per file** (`a768088`, `c5b713a`). Vitest 5 gives a suite no way to start the lab once for every file (the global setup runs in the main process, every file in a worker with its own module registry, and what a setup may pass must be serializable), and Nest's code-first GraphQL keeps one type storage per process, so two subgraphs cannot share one. The specification's shape — the lab inside the test process — is not what runs.
- **Six pnpm overrides hold five transitive packages at the version that has the fix** (`70ea9cf`): `uuid` under three Apollo and Google packages, `@graphql-tools/utils`, `@opentelemetry/core` and `glob` under `cacache`.
- **A pre-push hook in the clone refuses a red push** (`a0b73bd` for lint and the format check, `be9d22d` adding the unit tests). The specification asks CI for that (AC17), not the clone; `AGENTS.md` now names the hook and the `git config` that enables it.
- The steering recorded above was applied on the branch: `accounts` on the native MongoDB driver (`e872ac2` for the documents, `b65b228` for the service).

**What the pull request's body still lists as open, and which commits built each.** Two boxes of its Progress — "Ground truth, Newman, CI" and "Documentation" — were never ticked; both were built on the branch before the merge:

- Ground truth: `b209263`, the catalogue's shape and the snapshots generated from it and from the audit. The audit baseline at the merge holds zero advisories, as designed; the pins arrive with the services of Step 2.
- Newman: `421d2a4`, the Postman collections, one per microservice, under Newman.
- CI: `f094f43`, three jobs as the testing strategy asks; `56ef7ef`, building before lint and sorting with a comparator.
- Documentation: `72ced9a`, how to set up, test and exercise the lab; `7e81496`, the README's status and setup; `0b7985a`, the three SQL scenarios asked for during the session.
