# 002c-notifications, part 1 — reading and scope

*Sections 1, 2 and 3 of the specification's [index](README.md).*

## 1. Required Reading For The Implementor

Read these before opening an editor. Section-pinned, not whole documents.

### 1.a This Specification

Read this specification end to end first.

### 1.b Feature / Milestone Context

- [`.zazz/project/services/notifications.md`](../../project/services/notifications.md) — all of it. This is the contract for the API, and §1, §5 and §6 twice: the delivery flow, the outbound guard, the ten scenario rows and their markers.
- [`.zazz/project/implementation-plan.md`](../../project/implementation-plan.md) — §1 (who does what), §3 (ownership, order of work, what a service must show to be done), §7 (conventions).
- [`.zazz/architecture/security-model.md`](../../architecture/security-model.md) — §3 (safety rails), §4 (the functional baseline), §5 (how a deliberate flaw is added), §8 (running the lab safely).
- [`.zazz/architecture/testing-strategy.md`](../../architecture/testing-strategy.md) — §2 (layers), §3 (scenario tests in both directions), §4 (Postman and Newman), §7 (definition of done).
- [`.zazz/architecture/service-communication.md`](../../architecture/service-communication.md) — §5 (the internal REST contract), §6 (identity propagation), §7 (outbound: webhooks).
- [`.zazz/architecture/data-architecture.md`](../../architecture/data-architecture.md) — §4 (data access), §6 (entities), §8 (the fake data), §10 (reset).
- [`.zazz/architecture/api-design.md`](../../architecture/api-design.md) — §3 (conventions), §4 (adapter idioms), §5 (errors), §6 (the federated schema).
- [`.zazz/architecture/decisions/ADR-006-express-adapter-for-notifications.md`](../../architecture/decisions/ADR-006-express-adapter-for-notifications.md) — whole. Why this service is on Express and which idioms it exists to show.
- [`.zazz/architecture/decisions/ADR-008-safe-baseline-then-deliberate-flaws.md`](../../architecture/decisions/ADR-008-safe-baseline-then-deliberate-flaws.md), [`ADR-009-vulnerable-pins-one-workspace.md`](../../architecture/decisions/ADR-009-vulnerable-pins-one-workspace.md), [`ADR-010-services-never-call-each-other.md`](../../architecture/decisions/ADR-010-services-never-call-each-other.md) — whole. Short.
- [`.zazz/project/scenario-catalog.md`](../../project/scenario-catalog.md) — the rows of this service's ten scenarios and three pins, and "Catalogue file schema".
- [`docs/vulnerabilities/dependencies.md`](../../../docs/vulnerabilities/dependencies.md) — SCA-003, SCA-004, SCA-006 and "When the pins are installed".
- [`.zazz/project/requirements.md`](../../project/requirements.md) — FR-5.1 to FR-5.5, FR-6.2, FR-7.5, FR-8.1 to FR-8.3, FR-8.6, FR-9.2, FR-9.4, NFR-1, NFR-2, NFR-4, NFR-5, NFR-8, NFR-11, NFR-12.

### 1.c Prior Specifications In This Delivery Effort

- [`001-foundation.md`](../001-foundation/README.md) — §D-4 (the names of the test layers), §D-6 (guards and pipes are providers), §D-7 (fixed identifiers; reset recreates), §D-8 (reset needs the service token), §8 phase 3 (the skeleton each service starts from).

### 1.d Standards

This repository has no `standards/` directory and no `standards/index.yaml`. **None adopted.** [AGENTS.md](../../../AGENTS.md) stands in for it: its invariants, its "Shared-file coordination" rule and its "Repo-specific rules" are the standards for this specification.

**Verification step before writing code:** re-read the invariants and the repo-specific rules of `AGENTS.md`. Four are restated in [§2](#2-invariants). One rule from [repository-layout §4](../../architecture/repository-layout.md#4-conventions) is added here because it constrains every file name: no `vuln`, `unsafe` or `safe` in an identifier or a path.

### 1.e Existing Code References

- [`apps/notifications/src/announcements/`](../../../apps/notifications/src/announcements/) — the feature module every other one copies: entity, model, repository, service, resolver, the service's unit test.
- [`apps/notifications/test/app.int-spec.ts`](../../../apps/notifications/test/app.int-spec.ts) — how a test of this service starts it (the Express adapter, port 3103, secrets made for the run) and stops it.
- [`libs/testing/src/start.ts`](../../../libs/testing/src/start.ts) — `startService`: what it proves about the stop, and that it creates the application without `main.ts`. Anything `main.ts` does alone is not under test; [D-8](02-decisions-and-rules.md#d-8--the-json-body-parser-is-a-nestjs-middleware-class-registered-in-a-module) follows from that.
- [`libs/internal-auth/src/`](../../../libs/internal-auth/src/) — `Public`, `Roles`, `CurrentUser`, `UserId`, `graphContext`. `auth-guard.spec.ts` says which resolvers the global guard does not reach.
- [`libs/graphql/src/errors.ts`](../../../libs/graphql/src/errors.ts) — how an `HttpException` status becomes `extensions.code`.
- [`tests/api/collections.ts`](../../../tests/api/collections.ts) — `variablesIn` and `requestsIn`: the two checks every Postman request must pass without Newman.
- [`tests/e2e/outbound-watch.mjs`](../../../tests/e2e/outbound-watch.mjs) — what the end-to-end suite counts as leaving this machine: a connection, or a name resolution, to anything but `127.0.0.1`, `::1` and `localhost`. A request that makes this service *resolve* another name fails the lead agent's suite.

### 1.f Project Orientation

- [`AGENTS.md`](../../../AGENTS.md) — invariants, ownership of shared files, the repository commands, the rule about ports on a shared machine.
- [`docs/setup-and-testing.md`](../../../docs/setup-and-testing.md) on the base branch — §6 and §8: which suite takes which ports, how the lab is moved to other ports, and the convention for a command that was run on other than the default ports.

---

## 2. Invariants

The ten invariants of `AGENTS.md` hold verbatim. Six are load-bearing for this step.

### INVARIANT 1 — Never "fix" a vulnerable operation

A test that proves a flaw stopped being exploitable is a regression: restore the flaw, do not weaken the test. The nine vulnerable operations of this service are built to be exploitable, and stay so.

### INVARIANT 2 — Never upgrade or remove a vulnerable dependency pin

`node-fetch` 2.6.6, `ejs` 3.1.6 and `dot-prop` 4.1.0, once installed, stay. The four advisories they bring are findings the dependency scanner must report.

### INVARIANT 3 — A protected counterpart is a scoped claim

"This pattern defeats this flaw for identical input". Never "secure in general". Every test, module and catalogue entry of this service says it that way.

### INVARIANT 4 — Every vulnerable operation has a protected counterpart, and about one and a half safe operations for every vulnerable one

[ADR-013](../../architecture/decisions/ADR-013-counterpart-and-one-and-a-half-safe-per-vulnerable.md), decided on 2026-11-27. The nine vulnerable operations have sixteen counterparts between them, and every one is built: where the counterparts alone are more than the ratio has room for, they are built and the ratio gives way, because the evidence for a scenario outranks the number. Of the safe operations that are no scenario's counterpart, only those a flow, a test or a scenario needs are built ([D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not)); six more of the service specification's 28 exist for the ratio alone and are not built. What is left out is recorded in [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not) and [§13](06-change-log.md#13-implementation-and-review-change-log).

### INVARIANT 5 — Safety rails stay

Loopback only: the service on `127.0.0.1:3103`, and every listener a test starts on `127.0.0.1` by name. Fake data. Harmless markers: `zazzles-lab-marker`, `42`, arithmetic, a file a test creates under a temporary directory. No real credentials, no real file is read or written by an exploit, no request to a host that is not loopback, no name resolution that leaves this machine. No telemetry.

### INVARIANT 6 — Services never call each other

This service holds no client for another service. Its only outbound request is the webhook delivery, to a URL a caller saved or named, and its twins. A flow that needs two services is two calls made by the client.

Three rules from `AGENTS.md` that are not numbered invariants but bind every commit: names in code are neutral; generated ground truth is never hand-edited; a command is documented only after it has run.

---

## 3. Scope

### Approved Review Shape

This specification is approved for **one PR**. If implementation surfaces a need to split, stack or combine, stop for Deliverable Owner sign-off, update this section in place, and record the change in [§13](06-change-log.md#13-implementation-and-review-change-log).

**Rationale.** See the header.

**Review units owned by this specification.**

- One PR, `phase-2c-notifications` against `phase-1-foundation`. Acceptance boundary: [§6](03-criteria-and-tests.md#6-acceptance-criteria). Evidence boundary: [§7](03-criteria-and-tests.md#7-test-strategy), the pull request body and the report `.zazz/ephemeral/002c-notifications-report.md`.
- Inside the PR, two kinds of commit, as the implementation plan asks: the safe operations first, so that they can be reviewed as ordinary code; then each family of vulnerable operations, with its tests, in its own commit.

### Strict Scope Constraint

Every file this change writes is under `apps/notifications/`, `postman/notifications/`, `docs/vulnerabilities/`, `.zazz/specifications/002c-notifications.md` or `.zazz/ephemeral/`. Two shared files change, each by a command and never by an edit: `pnpm-lock.yaml` and `tests/expected-audit.json`. If implementation surfaces a need to modify anything else, stop and surface it to the lead agent.

The branch was cut at `421d2a4`. Scope is checked from there, not from the tip of the base, which the lead agent keeps moving: `git diff --stat 421d2a4..HEAD`.

### In Scope

| Path | New / Modified | Reason |
| --- | --- | --- |
| `.zazz/specifications/002c-notifications.md` | New | This specification |
| `apps/notifications/package.json` | Modified | The three pins, exact |
| `apps/notifications/src/config/` | Modified | `WEBHOOK_ALLOWED_ORIGINS`; the type declaration of `dot-prop` |
| `apps/notifications/src/database/` | Modified | The four tables in the data source's entity list |
| `apps/notifications/src/seed/` | Modified | The fake data of every table |
| `apps/notifications/src/announcements/` | Modified, New | The existing query; the JSON answer, the page, the notice, the sends, the twin that serves raw HTML |
| `apps/notifications/src/alerts/` | New | Alerts, rules, the imports, the `User` fields, and four twins |
| `apps/notifications/src/settings/` | New | The webhook URL and the channels, and the twin that walks a path |
| `apps/notifications/src/webhooks/` | New | The outbound guard, the client, the delivery record, the preview, the evaluation, and two twins |
| `apps/notifications/src/app.module.ts` | Modified | Wires the modules |
| `apps/notifications/scripts/notify.js` | New | The notifier command the sends run |
| `apps/notifications/views/` | New | The fixed templates |
| `apps/notifications/test/` | New, Modified | The suites of [§7](03-criteria-and-tests.md#7-test-strategy) |
| `postman/notifications/vuln-nestjs.notifications.postman_collection.json` | Modified | One request per scenario |
| `docs/vulnerabilities/<scenario>.md`, ten files; `sca-003.md`, `sca-004.md`, `sca-006.md` | New | One module per scenario, and one per pin |
| `pnpm-lock.yaml` | Modified, by `pnpm add` | The pins |
| `tests/expected-audit.json` | Rewritten, by `pnpm audit:update` | The four advisories |
| `.zazz/ephemeral/002c-notifications-run-log.md`, `-catalogue.json`, `-report.md` | New, ignored | The run log, the catalogue entries for the lead agent to add, the report |

### Out Of Scope

- `catalog/catalog.json`. The lead agent adds this service's entries and re-snapshots. This branch delivers them in `.zazz/ephemeral/002c-notifications-catalogue.json`.
- `tests/expected-hashes.json`, `tests/expected-scanner-findings.json`. Regenerated by the lead agent with the catalogue.
- `docs/vulnerabilities/index.md`, `docs/vulnerabilities/dependencies.md`, `.zzz` none. Both are shared. This branch reports what they need to say.
- `.zazz/specifications/README.md`. Shared. Its row for this specification says "Planned" until the lead agent updates it.
- The gateway's pass-through controllers for this service's `/internal/*` paths. The gateway's.
- Anything under `tests/e2e/`. The lead agent's, in Step 3.
- The six safe operations of [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not).
- A delivery queue, retries, back-off, real email or SMS, rate limits, a worker ([ADR-004](../../architecture/decisions/ADR-004-ephemeral-stores.md)).
- A receiver on port 4010 inside the whole lab. See [OQ-7](05-completion-and-prompt.md#10-open-questions).

---
