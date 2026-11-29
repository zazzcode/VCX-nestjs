# 001-foundation, part 2 — decisions and rules

*Sections 4 and 5 of the specification's [index](README.md).*

## Contents

- [4. Decisions](#4-decisions)
  - [D-1 — Applications as the CLI produces them; libraries as compiled packages](#d-1--applications-as-the-cli-produces-them-libraries-as-compiled-packages)
  - [D-2 — Automatic peer installation is off](#d-2--automatic-peer-installation-is-off)
  - [D-3 — What is left out of the scaffold](#d-3--what-is-left-out-of-the-scaffold)
  - [D-4 — One name for each test layer](#d-4--one-name-for-each-test-layer)
  - [D-5 — A sixth library: `libs/graphql`](#d-5--a-sixth-library-libsgraphql)
  - [D-6 — Guards and pipes are providers, not `main.ts` calls](#d-6--guards-and-pipes-are-providers-not-maints-calls)
  - [D-7 — Fixed identifiers; reset recreates, empties and reloads](#d-7--fixed-identifiers-reset-recreates-empties-and-reloads)
  - [D-8 — Reset on a service needs the service token; health is open](#d-8--reset-on-a-service-needs-the-service-token-health-is-open)
  - [D-9 — The lab starts in a test process, and in separate processes](#d-9--the-lab-starts-in-a-test-process-and-in-separate-processes)
  - [D-10 — The three unknowns are proven before anything is built on them](#d-10--the-three-unknowns-are-proven-before-anything-is-built-on-them)
  - [D-11 — A written validator, and a named retirement](#d-11--a-written-validator-and-a-named-retirement)
  - [D-12 — One lint and format configuration, scoped to code](#d-12--one-lint-and-format-configuration-scoped-to-code)
  - [D-13 — CI is three jobs](#d-13--ci-is-three-jobs)
  - [D-14 — The clean stop is asserted from outside](#d-14--the-clean-stop-is-asserted-from-outside)
  - [D-15 — `accounts` uses the native MongoDB driver](#d-15--accounts-uses-the-native-mongodb-driver)
- [5. Agent Implementation Rules](#5-agent-implementation-rules)
  - [Team Integration](#team-integration)
  - [Command Working Directory](#command-working-directory)
  - [Commit And Push](#commit-and-push)
  - [Scope Verification](#scope-verification)
  - [Autonomy Boundaries](#autonomy-boundaries)
  - [Run Log](#run-log)
  - [Execution Tracking](#execution-tracking)
  - [Lead Agent / Contributor Agent Coordination](#lead-agent--contributor-agent-coordination)
  - [Independent QA / Verification Agents](#independent-qa--verification-agents)
  - [Halt Conditions](#halt-conditions)

## 4. Decisions

Each answers "why this over the obvious alternative?"

### D-1 — Applications as the CLI produces them; libraries as compiled packages

**Decision.** Each application is what `nest new` produces — its own `package.json`, `nest-cli.json`, `tsconfig.json` — plus the lab's additions. Each library is a small workspace package with `"exports"` pointing at its compiled `dist/`. `pnpm build` builds libraries before applications, in workspace order. Vitest resolves `@zazzles/exchange-*` to the libraries' TypeScript sources, never to `dist/`.

**Why.** An application imports a library by package name, which Node resolves under ESM without a bundler. Loading the TypeScript sources at run time is not possible: Node strips types but does not transform decorators, which is what Nest's injection needs. Tests, however, must not depend on a build: a stale `dist/` would let a test pass against yesterday's library.

### D-2 — Automatic peer installation is off

**Decision.** `autoInstallPeers: false` in `pnpm-workspace.yaml`. Every peer a workspace needs is declared in its own `package.json`.

**Why.** `@nestjs/core` declares `@nestjs/platform-express` as a required peer, so pnpm would install Express into the three Fastify services. The lab attributes a dependency finding to a service, and shows the two adapters side by side. An Express adapter in `apps/trading` blurs both. The cost is one install warning per Fastify workspace, which is honest: Nest's core names that peer and the lab deliberately does not satisfy it.

### D-3 — What is left out of the scaffold

**Decision.** `@nestjs/observe` (telemetry), `@nestjs/mau` (the CLI that deploys to the Mau cloud), the scaffold's own `AGENTS.md` and `README.md`, and `source-map-support`, which the generated code does not use.

**Why.** The lab sends no telemetry and is never deployed. This repository has its own `AGENTS.md`. An unused dependency is noise for a dependency scanner and for a reader.

### D-4 — One name for each test layer

**Decision.** Three patterns, three commands.

| Layer | Files | Command |
| --- | --- | --- |
| Unit | `*.spec.ts` beside the code, under `src/` | `pnpm test` |
| Integration: one service, its own store, `app.inject()` or its real port | `apps/<service>/test/**/*.int-spec.ts` | `pnpm test:int` |
| End to end: the whole lab | `tests/e2e/*.e2e-spec.ts` | `pnpm test:e2e` |

**Why.** The testing strategy names a fourth layer, "Service API", in `test/api/*.spec.ts`, which differs from the integration layer only in whether the request goes through a real port. The repository layout, the catalogue example and the implementation plan name three. Four names for three kinds of test guarantee that a file lands in the wrong suite, and `*.spec.ts` under `test/` would be collected by the unit runner. The "Service API" layer is kept as a description of what an integration file may do, and the documents are updated to say so.

### D-5 — A sixth library: `libs/graphql`

**Decision.** `@zazzles/exchange-graphql` holds the `Decimal`, `DateTime` and `JSON` scalars and the pagination limit (default 50, cap 200).

**Why.** Every subgraph must define the same scalar with the same behaviour, or a value serialised by one service is refused by another. Three copies of the class drift, and the drift would appear only at the gateway. The plan lists five libraries; this is the sixth, and the one place the shared conventions of the service specifications are code.

### D-6 — Guards and pipes are providers, not `main.ts` calls

**Decision.** The authentication guard, the roles guard and the global `ValidationPipe` are registered as `APP_GUARD` and `APP_PIPE` providers.

**Why.** `app.useGlobalGuards()` in `main.ts` applies only to an application created through `main.ts`. A test that builds the application from its module would run without the guards unless it repeated the registration, which is how an authorization test passes against an unguarded application. Providers travel with the module.

### D-7 — Fixed identifiers; reset recreates, empties and reloads

**Decision.** Seeded records carry the fixed identifiers of `libs/lab-data`. In the relational stores, reset is `synchronize`, then `clear` of every entity, then the seed module. In `accounts`, reset drops and recreates each collection with its indexes, then runs the seed module.

**Why.** A scanner must see the same target on every run (NFR-4). An identifier minted by the store changes after a reset, and a MySQL auto-increment counter survives a `DELETE`. `synchronize` first because a scenario is allowed to drop a table, and reset has to undo that.

### D-8 — Reset on a service needs the service token; health is open

**Decision.** `GET /internal/health` is `@Public()`. `POST /internal/lab/reset` requires `x-internal-token`. The gateway's `POST /api/v1/lab/reset` is open, and presents the token.

**Why.** Reset is destructive, and the architecture says a call made on the system's behalf presents the token. The launcher needs no credential, and should hold none: it only reads health.

### D-9 — The lab starts in a test process, and in separate processes

**Decision.** `libs/testing` starts the four modules in the test process for the end-to-end suite. `scripts/start.mjs` starts the four built entry points as separate processes for a person, a scanner and Newman. Both use the same environment contract.

**Why.** In-process, a test can read what the services observed — the protocol of each request, the temporary directories — without a debugging endpoint. Separate processes prove the entry points a person actually runs. One mechanism cannot do both.

### D-10 — The three unknowns are proven before anything is built on them

**Decision.** In this order, each in a throwaway project outside the repository: the code-first generator with TypeScript 6; the native `mongodb` driver against `mongodb-memory-server`, with one collection and a fixed string `_id`; `mysql-memory-server`. Each result goes into the pull request as soon as it is known.

**Why.** A fallback changes the shape of everything after it. The fallbacks that remain are the plan's: TypeScript 5.9.3, and a generous timeout for the trading tests. The second unknown was TypeORM against MongoDB until the Project Owner decided [D-15](#d-15--accounts-uses-the-native-mongodb-driver).

### D-11 — A written validator, and a named retirement

**Decision.** `scripts/check-scenarios.mjs` validates the catalogue itself, against the rules the lab depends on; `catalog/catalog.schema.json` is the reference a reader and an editor use. `pnpm audit:update --retire <id>[,<id>…]` refuses to remove an advisory from the snapshot that was not named.

**Why.** No schema library is added for one script: a dependency that exists only to check a file is another entry in every audit. The retirement rule is in the testing strategy and the decision record; the script it was carried over from does not implement it.

### D-12 — One lint and format configuration, scoped to code

**Decision.** A root `.oxlintrc.json` and `.prettierrc`. Prettier formats `apps/`, `libs/`, `scripts/`, `tests/`, `catalog/`, `postman/` and the root configuration files. It does not format Markdown.

**Why.** Nine copies of a lint configuration become nine configurations. The documentation under `.zazz/` and `docs/` is hand-formatted Markdown with tables; reformatting it would bury this change under noise.

### D-13 — CI is three jobs

**Decision.** `test` (install, static, unit, integration, build, end to end, Newman), `ground-truth` (`scenario:check`, `audit:check`) and `audit` (the raw audit, never blocking). Every job that starts the lab checks afterwards that no `mongod` or `mysqld` is left.

**Why.** The testing strategy requires the audit to be visible without stopping the tests, and the ground truth to be its own job. Splitting the rest into six jobs would pay six installs to gain nothing: the steps share one cache of database binaries and run in a minute or two.

### D-14 — The clean stop is asserted from outside

**Decision.** Before the lab starts, `libs/testing` records the `mongod` and `mysqld` processes and the temporary directories the two memory-server packages create. After it stops, both sets must be what they were.

**Why.** The assertion does not depend on what each store chooses to expose, works for the in-process lab and for `pnpm start`, and is not confused by a database the machine already runs.

### D-15 — `accounts` uses the native MongoDB driver

**Decision.** `accounts` reaches MongoDB through the native `mongodb` driver, with documents as plain JSON. `typeorm` and `@nestjs/typeorm` are not dependencies of `apps/accounts`. `trading` and `notifications` stay on TypeORM.

**Why.** The Project Owner decided it on 2026-11-26, during implementation: [ADR-011](../../architecture/decisions/ADR-011-native-mongodb-driver-for-accounts.md). It removes the proof the plan asked for, and the rework a failed proof would have caused in the middle of Step 2, and it puts the NoSQL scenarios in the driver's own language.

---

## 5. Agent Implementation Rules

### Team Integration

Commit and push only to `phase-1-foundation`. Do not merge to `main`. The Project Owner merges.

### Command Working Directory

Every command is run from the repository root unless `docs/setup-and-testing.md` says otherwise.

```bash
pnpm install --frozen-lockfile
pnpm lint && pnpm format:check
pnpm test && pnpm test:int
pnpm build && pnpm test:e2e
pnpm scenario:check && pnpm audit:check
```

### Commit And Push

The standing instruction of the Project Owner overrides the template's default: **commit and push at every checkpoint, not only at the end.** A checkpoint is a verified piece — the specification; the workspace root with `pnpm install` green; each library with its unit tests green; each application with its integration test green; the end-to-end suite green; CI green; the documentation. Each commit is green on its own, its message follows Conventional Commits, and its body says why. Each proven unknown is reported in the pull request the moment it is known.

### Scope Verification

`git diff main --stat` lists exactly the paths in §3. `git diff main --stat | grep -v -E '^( apps/| libs/| scripts/| tests/| postman/| catalog/| docs/| \.zazz/| \.github/)'` must show only the root files named in §3.

### Autonomy Boundaries

Hard constraints:

- Scope in §3 and the review shape.
- The invariants in §2.
- Public contracts: the scripts of [repository-layout §5](../../architecture/repository-layout.md#5-root-scripts); the ports and environment variables of [project.md §7](../../architecture/project.md#7-cross-cutting-concerns); the `/internal/*` contract of [service-communication §5](../../architecture/service-communication.md#5-internal-rest-contract); the three `tests/expected-*.json` file names; the package names.
- Acceptance criteria in §6. Halt conditions below.

Adaptive guidance:

- File names inside a library or a feature module, helper names, test organisation, the bodies in §8.

This session runs unattended. An open question is resolved by its default, and the resolution is recorded in the run log and listed in the pull request for the Project Owner to overrule.

### Run Log

Maintain `.zazz/ephemeral/001-foundation-run-log.md`. Append after each open-question resolution, each proven unknown, each phase completion, each deviation. Never rewrite an entry.

### Execution Tracking

The run log and the pull request are the record.

- **Authoritative record:** the pull request, with its acceptance-criteria checklist.
- **Fallback:** the run log, if the pull request cannot be reached.

### Lead Agent / Contributor Agent Coordination

The Lead Agent implements alone. The only delegation is the verifier in §12, which changes nothing.

| Phase / task | Responsible agent | Allowed scope | Required evidence |
| --- | --- | --- | --- |
| §8, phases 0 to 6 | Lead Agent | §3 | Commands and results in the run log and the PR |
| Verification | Verifier Agent | Read and run only | PASS or FAIL per criterion |

### Independent QA / Verification Agents

One fresh-context Verifier Agent after the definition of done is met. Its prompt is in §12.

### Halt Conditions

Stop and surface to the Project Owner if any of these occur:

1. Scope verification shows a path outside §3.
2. Implementation needs to modify a service specification's operations, scenarios or counts, a decision record, `SECURITY.md`, or a repository setting.
3. The same automated test fails three times in a row for a reason not understood.
4. A fallback from D-10 is needed *and* it changes a public contract: the TypeScript version, a package name, a script name, the lockfile's ability to install frozen.
5. The baseline audit is not clean, and the advisory is not in a package this specification can change.
6. A change would break an invariant of `AGENTS.md`.
7. Any write outside the repository other than the throwaway project of phase 0, the package-manager caches, and the two database binaries.

"Surface" in an unattended session means: stop that line of work, record it in the run log, and continue with what does not depend on it.

---
