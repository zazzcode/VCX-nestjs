# 001-foundation, part 1 — reading and scope

*Sections 1, 2 and 3 of the specification's [index](README.md).*

## 1. Required Reading For The Implementor

Read these before opening an editor. Section-pinned, not whole documents.

### 1.a This Specification

Read this specification end to end first.

### 1.b Feature / Milestone Context

- [`.zazz/project/implementation-plan.md`](../../project/implementation-plan.md) — §1 (who does what), §2 (what the scaffolding must contain), §7 (conventions), §8 (facts from the spike).
- [`.zazz/architecture/repository-layout.md`](../../architecture/repository-layout.md) — §1 (shape), §3 (tooling and versions), §4 (conventions), §5 (root scripts).
- [`.zazz/architecture/service-communication.md`](../../architecture/service-communication.md) — §3 (the graph), §4 (HTTP/2 and the `libs/http2` exports), §5 (internal REST contract), §6 (identity propagation), §8 (startup order).
- [`.zazz/architecture/data-architecture.md`](../../architecture/data-architecture.md) — §1 (one store per service), §4 (data access), §8 (the fake data), §10 (reset).
- [`.zazz/architecture/project.md`](../../architecture/project.md) — §7 (cross-cutting concerns: configuration, lifecycle), §10 (risks T2, T4, T7).
- [`.zazz/architecture/security-model.md`](../../architecture/security-model.md) — §3 (safety rails), §4 (functional baseline).
- [`.zazz/architecture/testing-strategy.md`](../../architecture/testing-strategy.md) — §2 (layers), §5 (ground truth), §6 (CI), §7 (definition of done).
- [`.zazz/project/scenario-catalog.md`](../../project/scenario-catalog.md) — "Catalogue file schema".
- [`.zazz/project/requirements.md`](../../project/requirements.md) — FR-6.1, 6.3 to 6.7, FR-7.1 to 7.4, 7.6, FR-8.7, FR-9.1, 9.3 to 9.5, NFR-1, NFR-6, NFR-7, NFR-9 to NFR-11.

### 1.c Prior Specifications In This Delivery Effort

N/A. This is the first deliverable specification. Step 0 was the plan and the [service specifications](../../project/services/README.md), merged in [pull request 1](https://github.com/zazzcode/vuln-nestjs/pull/1).

### 1.d Standards

This repository has no `standards/` directory and no `standards/index.yaml`. [AGENTS.md](../../../AGENTS.md) stands in for it: its invariants and its "repo-specific rules" are the standards for this specification.

**Verification step before writing code:** re-read the invariants and the repo-specific rules of `AGENTS.md`. They are restated in §2 and §5.

### 1.e Existing Code References

Nothing in this repository can run yet. Two references are read from outside it:

- `vuln-nextjs`, at commit `b97bfc7` on this machine's clone: `scripts/check-scenarios.mjs` and `scripts/check-audit.mjs` — the ground-truth design this lab carries over.
- `vuln-nextjs`, `pnpm-workspace.yaml` — `saveExact` and `allowBuilds`.

### 1.f Project Orientation

- [AGENTS.md](../../../AGENTS.md) — invariants, branch scope, ownership of shared files, repo-specific rules.

---

## 2. Invariants

The ten invariants of `AGENTS.md` hold verbatim. Four of them are load-bearing for this step and are restated here.

### INVARIANT 1 — No scenario is added by the scaffolding

The catalogue starts empty. No vulnerable operation and no vulnerable dependency pin is installed on this branch. A service's functional baseline is written safely.

### INVARIANT 2 — Safety rails stay

Loopback only. Fake data. Harmless markers. No real credentials or files. No telemetry: `@nestjs/observe` is not installed, and neither is `@nestjs/mau`, the deployment CLI of the NestJS scaffold.

### INVARIANT 3 — Services never call each other

Only the gateway holds a client for a service. A lint rule fails a backend service that imports `@zazzles/exchange-http2`, and any application that imports another application.

### INVARIANT 4 — Generated ground truth is never hand-edited

`tests/expected-*.json` are written by `pnpm scenario:update` and `pnpm audit:update` only.

---

## 3. Scope

### Approved Review Shape

This specification is approved for **one PR**. If implementation surfaces a need to split, stack or combine, stop for Deliverable Owner sign-off, update this section in place, and record the change in §13.

**Rationale.** See the header. Every piece proves another: the libraries by the services, the services by the gateway, the gateway by the end-to-end suite.

**Review units owned by this specification.**

- One PR — the whole scaffolding. Acceptance boundary: §6. Evidence boundary: §7 and the pull request body.

### Strict Scope Constraint

Every file in this change is under the repository root, in the paths listed below. If implementation surfaces a need to modify a path that is not listed — in particular a service specification, a decision record or `SECURITY.md` — stop and surface it to the Deliverable Owner, or add it here and record it in §13.

### In Scope

| Path | New / Modified | Reason |
| --- | --- | --- |
| `package.json`, `pnpm-workspace.yaml`, `pnpm-lock.yaml` | New | The workspace, exact pins, denied build scripts |
| `tsconfig.base.json`, `vitest.config.ts`, `vitest.config.e2e.ts` | New | Shared compiler options, the root unit and end-to-end runners |
| `.oxlintrc.json`, `.prettierrc`, `.prettierignore` | New | One lint and format configuration at the root |
| `.gitignore` | Modified | Build output of libraries, the Newman report |
| `libs/config/` | New | Typed environment, the service registry, the loopback assertion |
| `libs/lab-data/` | New | The fixed identifiers of the fake users, the markets' starting prices |
| `libs/graphql/` | New | The `Decimal`, `DateTime` and `JSON` scalars, the pagination limit |
| `libs/http2/` | New | The HTTP/2 fetch, the JSON client, the transport per service |
| `libs/internal-auth/` | New | Guards, decorators, the service-token check |
| `libs/testing/` | New | Start and stop one service or the whole lab from a test, call the graph |
| `apps/accounts/`, `apps/trading/`, `apps/notifications/`, `apps/gateway/` | New | Each application: `main.ts`, module, configuration, store, seed, health, the GraphQL module, one feature module, tests |
| `catalog/catalog.json`, `catalog/catalog.schema.json` | New | The empty catalogue and its schema |
| `scripts/` | New | The launcher, the scenario and audit checks and their unit tests |
| `tests/` | New | `e2e/`, the three `expected-*.json` snapshots, the manifest test |
| `postman/` | New | The collection and the environment |
| `.github/workflows/ci.yml` | New | CI |
| `docs/setup-and-testing.md`, `docs/README.md`, `docs/architecture.md`, `docs/vulnerabilities/index.md`, `docs/vulnerabilities/dependencies.md` | New or Modified | Setup and testing written from commands that ran; status lines that were made untrue |
| `README.md` | Modified | Status, setup and run, repository layout |
| `AGENTS.md` | Modified | "Repository commands", the library list in the ownership rule |
| `.zazz/specifications/README.md`, `.zazz/specifications/001-foundation.md` | New or Modified | The specification and its index |
| `.zazz/README.md`, `.zazz/project/README.md`, `.zazz/project/implementation-plan.md`, `.zazz/project/scenario-catalog.md` | Modified | What this change made untrue: the status of Step 1, the library list, the catalogue schema |
| `.zazz/architecture/README.md`, `.zazz/architecture/project.md`, `.zazz/architecture/repository-layout.md`, `.zazz/architecture/service-communication.md`, `.zazz/architecture/data-architecture.md`, `.zazz/architecture/testing-strategy.md` | Modified | Risks T2, T4, T7 closed (T2 through ADR-011). Versions confirmed. The test layer names. The library list |
| `.zazz/architecture/decisions/ADR-011-native-mongodb-driver-for-accounts.md`, `.zazz/architecture/decisions/README.md` | New / Modified | The decision that `accounts` uses the native MongoDB driver, and its index. Directed by the Project Owner during implementation: see §13 |
| `.zazz/project/services/*.md` | Modified | Only two things: the test-layer names in their "API tests" sections, to match §D-4, and one sentence in the accounts specification on how its store is reached, to match ADR-011. No operation, no scenario and no count changes |

### Out Of Scope

- Any vulnerable operation, any scenario, any catalogue entry. Step 2.
- Any vulnerable dependency pin, including the three that Step 2 installs with its services. Step 2 on the service's branch; Step 4 for the rest.
- Any operation of a [service specification](../../project/services/README.md) beyond the one feature module each service needs as its pattern. Step 2.
- The gateway's pass-through controllers, its status and ticker pages, its OpenAPI document, CORS, CSRF, its exception filter. Step 2.
- The full fake data of [data-architecture §8](../../architecture/data-architecture.md#8-the-fake-data). One entity per service is seeded here. Step 2.
- The Postman folders per service and the requests per scenario. Step 3.
- `WEBHOOK_ALLOWED_ORIGINS`, `PARTNER_ORIGINS` and `REDIRECT_ORIGINS`. Each service reads them when Step 2 gives it a reason to.
- Persistence, retries, metrics, tracing, health probes of a running system. [ADR-004](../../architecture/decisions/ADR-004-ephemeral-stores.md).

---
