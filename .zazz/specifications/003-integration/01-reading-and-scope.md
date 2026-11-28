# 003-integration, part 1 — reading and scope

*Sections 1, 2 and 3 of the specification's [index](README.md).*

## 1. Required reading

Read these before opening an editor. Section-pinned, not whole documents.

### 1.a This specification

Read it end to end first.

### 1.b Feature and milestone context

- [AGENTS.md](../../../AGENTS.md): the invariants, the shared-file rule, the commands, the repo-specific rules.
- [implementation-plan.md](../../project/implementation-plan.md): section 4 (this step), section 7 (the conventions of every step).
- [gateway.md](../../project/services/gateway.md): section 5, the row GQL-007; section 6 (what the end-to-end layer proves).
- [accounts.md](../../project/services/accounts.md), [notifications.md](../../project/services/notifications.md): the rows SSRF-002, SSRF-001 and SSRF-003, and the protected counterparts each names.
- [security-model.md](../../architecture/security-model.md): section 3 (the safety rails), the row "Local process → backend service, directly" of the table of callers, and section 5 (how a deliberate flaw is added).
- [testing-strategy.md](../../architecture/testing-strategy.md): section 2, "End to end: four processes"; section 3 (both directions); section 4 (Postman: a request per scenario); section 5 (ground truth); section 7 (definition of done).

### 1.c Prior specifications in this effort

- [002d-gateway.md](../002d-gateway.md): section 8 (the payload of each of the thirteen scenarios, to send unchanged), section 4 D-5 and section 13 (what the subgraphs need for GQL-007).
- [001-foundation.md](../001-foundation/README.md): the end-to-end suite and the ground-truth scripts it left.

### 1.d Standards

This repository has no `standards/` directory. [AGENTS.md](../../../AGENTS.md) stands in for it. **Verification step before writing code:** re-read its invariants and its repo-specific rules; they are restated in section 2 and section 5.

### 1.e Existing code to mirror

- `tests/e2e/lab.ts` — `useLab()`: one lab per file, started by the launcher's own code, stopped under four checks.
- `tests/e2e/graph.e2e-spec.ts` — the shape of an end-to-end test: the gateway's address, a token signed with the run's secret, `errorCode`.
- `apps/gateway/test/scenarios/{gql,config,edge}.int-spec.ts` — the thirteen scenarios against stand-ins. The end-to-end tests send the same payloads to the real services.
- `apps/gateway/test/subgraphs.ts` — how the stand-in plays the hardened half of GQL-007 (a 403 and a JSON error), which the real subgraphs now answer too.
- `libs/internal-auth/src/auth.guard.ts` — what `@ServiceToken()` requires of a route; the comparison it uses is now shared (`secret.ts`).

---

## 2. Invariants

The ten invariants of [AGENTS.md](../../../AGENTS.md), verbatim. Those this deliverable touches most:

- **INVARIANT 1 — Never "fix" a vulnerable operation.** A test that proves a flaw stopped being exploitable is a regression: restore the flaw, do not weaken the test.
- **INVARIANT 3 — A protected counterpart is a scoped claim.** "This pattern defeats this flaw for identical input" — never "secure in general".
- **INVARIANT 4 — Every vulnerable operation has a protected counterpart**, and the lab keeps about one and a half safe operations for every vulnerable one. Where the two disagree, the counterpart is built and the ratio gives way.
- **INVARIANT 5 — Safety rails stay.** Loopback only, fake data, harmless markers (`42`, `zazzles-lab-marker`), no real credentials or files, no telemetry.
- **INVARIANT 6 — Services never call each other.** A flow that needs two services is two calls made by the client. (The scenarios of request forgery are the deliberate exception in the product; no production code of this step makes one service call another.)
- **INVARIANT 7 — Generated ground truth is never hand-edited.** Re-snapshot in the same commit as the change that justifies it.
- **INVARIANT 9 — Never document a command that has not been run.**
- **INVARIANT 10 — Names in code stay neutral.** Identifiers and paths describe the feature, not the flaw.

---

## 3. Scope

### Approved review shape

One pull request, as the header records. If implementation shows a need to split it, stop for the Project Owner's sign-off, amend this section in place and record the change in section 13.

**Rationale.** The parts depend on each other: the end-to-end test of GQL-007 is meaningless without the subgraph half, and the catalogue entry of GQL-007 names that test. Separate pull requests were rejected for that reason. The documentation pass is the one sibling, because it is reviewed as prose against code (D-8).

**Review units owned by this specification.**

- One PR — the catalogue completed, GQL-007's subgraph half with its three test layers, the end-to-end suite, the request check. Evidence boundary: the commands of section 6, each exit code read.

### Strict scope constraint

Every file this specification adds or changes is under `tests/e2e/`, `scripts/check-scenarios.{mjs,spec.ts}`, `catalog/`, the two ground-truth files under `tests/`, `libs/internal-auth/src/`, the GraphQL module of accounts and that of trading with the one plugin file beside it, the tests of trading — one new file and the four that call `_entities` — section GQL-007 of `docs/vulnerabilities/gql.md`, the scenario catalogue document `.zazz/project/scenario-catalog.md`, and this file. A file outside it stops the work (section 5).

### In scope

| Path | New / modified | Reason |
| --- | --- | --- |
| `catalog/catalog.json`, `tests/expected-hashes.json`, `tests/expected-scanner-findings.json` | modified | The gateway's thirteen entries, registered in the order of merge; the entry of GQL-007 corrected to the files that now carry the flaw and its counterparts; re-snapshotted |
| `libs/internal-auth/src/secret.ts`, `secret.spec.ts`, `auth.guard.ts`, `index.ts` | new, modified | `sameSecret`, the comparison the guard already made, moved to a file of its own and exported for the plugin, with its tests; the guard imports it |
| `apps/trading/src/graphql/federation-queries.plugin.ts` | new | The counterpart of GQL-007: an Apollo Server plugin that answers `_entities` and `_service` only to the service token |
| `apps/trading/src/graphql/graphql.module.ts` | modified | Registers the plugin: the hardened setting, with its marker |
| `apps/trading/test/federation-queries.int-spec.ts` | new | The counterpart proven in the service alone, both directions |
| `apps/trading/test/app.int-spec.ts`, `safe.int-spec.ts`, `scenarios/access.int-spec.ts`, `scenarios/graph.int-spec.ts` | modified | Their `_entities` calls present the service token, as the gateway does on every fetch. No assertion changes: with the token presented, it is the resolver that answers or refuses |


| `apps/accounts/src/graphql/graphql.module.ts` | modified | The marker of GQL-007 on the weak setting. A comment: the behaviour of accounts does not change, and nothing in `apps/notifications` changes |
| `tests/e2e/scenarios-graphql.e2e-spec.ts` | new | GQL-001 to GQL-004 and GQL-007 against the real lab |
| `tests/e2e/scenarios-config.e2e-spec.ts` | new | CONFIG-001 to CONFIG-004 against the real lab |
| `tests/e2e/scenarios-edge.e2e-spec.ts` | new | REDIR-001, XSS-003, COOKIE-003, INFO-002 against the real lab; then the gateway with trading gone |
| `tests/e2e/scenarios-ssrf.e2e-spec.ts` | new | SSRF-001, SSRF-002, SSRF-003: the request reaches a sibling service |
| `tests/e2e/scenarios.ts` | new, if two files need the same helper | Tokens of the fake users, a call over HTTP/2 cleartext, the payloads |
| `scripts/check-scenarios.mjs`, `scripts/check-scenarios.spec.ts` | modified | `pnpm scenario:check` fails when a scenario has no request under `postman/` |
| `docs/vulnerabilities/gql.md` | modified | Section GQL-007 only: the three subgraphs as built, every command in it run by the lead |
| `.zazz/specifications/003-integration.md`, `.zazz/specifications/README.md` | new, modified | This file; its row in the index |
| `AGENTS.md`, `.zazz/architecture/testing-strategy.md` | modified | One line each, saying what `pnpm scenario:check` fails on since this step: a registered scenario with no request named after it |
| `.zazz/project/scenario-catalog.md` | modified | Aligned with `catalog/catalog.json` and the code after the review of the documentation pass: INJECT-002's and PROTO-003's categories, a line of convention on a row's path (section 13, the fifth entry) |

### Out of scope

- Everything else under `docs/vulnerabilities/`: the documentation pass, sibling branch `phase-3a-vulnerability-docs`, which also makes `index.md` the table of every scenario.
- `postman/`: complete. On 2026-11-28, 152 requests, one named after each of the 77 scenarios and none without a test script; the eight pins have no request, no HTTP request showing an advisory.
- `apps/gateway/**`: the gateway's half of GQL-007 is built and reviewed (#6); its settings do not change.
- The behaviour of `apps/accounts/**`: accounts keeps the flaw (D-2).
- Dependencies nothing imports, the contracts' counts, the setup page: the cleanup pull request after this one.
- `tests/e2e/{lab,graph,transport,launcher}.e2e-spec.ts`: the scaffolding's four files prove the join of three services, the protocols, reset and the clean stop. They change only if a test of this step needs a helper of `lab.ts`.

---
