# 001-foundation, part 3 — criteria and tests

*Sections 6 and 7 of the specification's [index](README.md).*

## 6. Acceptance Criteria

- **AC1 — Install, pinned.** From a clean clone, with Node 24.11 or later and pnpm 12.23.0, `pnpm install --frozen-lockfile` exits 0 and no install script runs. Every dependency in every `package.json` is an exact version or a `workspace:` reference. No manifest contains `@nestjs/observe` or `@nestjs/mau`. `apps/accounts` depends on neither `typeorm` nor `@nestjs/typeorm`. Verified by: `pnpm install --frozen-lockfile` and `tests/manifests.spec.ts`.
- **AC2 — Static checks.** `pnpm lint` (oxlint, type-aware) and `pnpm format:check` exit 0. A file under `apps/accounts/` that imports `@zazzles/exchange-http2`, or `apps/accounts/` that imports from `apps/trading/`, fails `pnpm lint`. Verified by: the two commands, and one run of each violation recorded in the pull request.
- **AC3 — Libraries.** `pnpm build` builds the six libraries before any application, and each library has a passing unit test. Verified by: `pnpm build && pnpm test`.
- **AC4 — Every service starts alone.** For each of `accounts`, `trading`, `notifications`: started with its own store on its own port, `GET /internal/health` answers `200` with `status: "ok"`, the service's name and its store as connected; the listener's address is exactly `127.0.0.1`; a GraphQL query against the service's own `/graphql` returns the seeded record. Verified by: `apps/<service>/test/app.int-spec.ts`, run by `pnpm test:int`.
- **AC5 — Authentication on both surfaces.** In `accounts`, `user(id)` refuses a request with no token with `extensions.code` `UNAUTHENTICATED`, refuses a `USER` token with `FORBIDDEN`, and answers an `ADMIN` token with the seeded user. `GET /internal/users` answers `401` and `403` in the same cases and `200` for the administrator. Verified by: `apps/accounts/test/app.int-spec.ts`.
- **AC6 — Federation.** The gateway composes the three subgraphs at start and answers, in one query, fields owned by each of the three services. A query for an order's `user { id email }` is answered from `trading` and `accounts` together, through an entity reference that carries `@provides(fields: "id")`. Verified by: `tests/e2e/graph.e2e-spec.ts`.
- **AC7 — Transports.** Requests the gateway sends reach `accounts` and `trading` as `HTTP/2.0` and `notifications` as `HTTP/1.1`. A client's own request reaches the gateway as `HTTP/1.1`. Verified by: `tests/e2e/transport.e2e-spec.ts`.
- **AC8 — Header forwarding.** A bearer token sent to the gateway reaches the service that owns the field: the same query answers `UNAUTHENTICATED` without a token and succeeds with one. Verified by: `tests/e2e/graph.e2e-spec.ts`.
- **AC9 — Health.** `GET /api/v1/health` answers `200` with one entry per service and its store, and no key that names a version or holds an environment value. Verified by: `tests/e2e/lab.e2e-spec.ts`.
- **AC10 — Reset.** After seeded data is changed, `POST /api/v1/lab/reset` answers `200` with one status per service, and every store holds exactly the fake data it held at start, identifiers included. A service that fails to reset is reported by name. Verified by: `tests/e2e/lab.e2e-spec.ts` and `apps/gateway/test/lab.int-spec.ts`.
- **AC11 — Clean stop.** After the end-to-end suite stops the lab, and separately after `pnpm start` is sent `SIGINT`, no `mongod` or `mysqld` process and no temporary directory of the two memory-server packages remain that were not there before. Verified by: the end of `tests/e2e/global-setup.ts`, which fails the run, and one recorded run of `pnpm start` interrupted with Ctrl-C.
- **AC12 — Secrets of a run.** `pnpm start` gives all four processes a `JWT_SECRET` and an `INTERNAL_SERVICE_TOKEN` generated for that run, and writes neither to disk. A service started without either refuses to listen. Verified by: `scripts/start.spec.ts` and `libs/config/src/environment.spec.ts`.
- **AC13 — Ground truth.** `pnpm scenario:check` exits 0 against the committed snapshots and fails on a catalogue with a duplicate identifier, an entry whose `source` does not exist, and an entry with neither a counterpart nor a hardened value. `pnpm scenario:update` leaves the committed files byte-identical. `pnpm audit:check` exits 0. `pnpm audit:update --retire <id>` exits 1 when the audit no longer reports an advisory the snapshot holds and the advisory was not named. Verified by: the commands, and `scripts/check-scenarios.spec.ts` and `scripts/check-audit.spec.ts`.
- **AC14 — One command per suite.** `pnpm test`, `pnpm test:int`, `pnpm test:e2e` and `pnpm test:api` each exit 0, `test:api` against a running stack. Verified by: the four commands.
- **AC15 — The launcher.** `pnpm start` builds what is missing, starts the three backend services, waits for each `/internal/health`, then starts the gateway and waits for `/api/v1/health`. Interrupted, it stops the gateway first and exits 0. Verified by: a recorded run.
- **AC16 — The three unknowns.** (a) The code-first generator produces a federation schema with TypeScript 6.0.3, or the fallback is applied and recorded. (b) The native `mongodb` driver creates, reads, updates and deletes one real `accounts` document with a fixed string `_id`, in a `mongod` that `mongodb-memory-server` started, and `apps/accounts` does not depend on TypeORM. (c) `mysql-memory-server` starts on this machine: the download size and the start time on a warm cache are recorded. Verified by: AC4 for (b) and (c); `apps/accounts/test/schema.int-spec.ts` for (a); the measurements in the pull request and in [repository-layout §3](../../architecture/repository-layout.md#3-tooling-and-versions).
- **AC17 — CI.** `.github/workflows/ci.yml` runs on pull requests and on `main`: install, static, unit, integration, build, end to end, Newman, the audit as information, the ground truth in its own job. Verified by: a green run on this pull request.
- **AC18 — Documentation.** `docs/setup-and-testing.md` exists and every command in it was run before it was written. `AGENTS.md` "Repository commands" names the commands that exist. Verified by: review against the run log.
- **AC19 — Scope clean.** `git diff main --stat` lists exactly the paths in §3. Verified by: the command in §5.

---

## 7. Test Strategy

Test value rule: every automated test below proves an acceptance criterion, an invariant or a named risk. No test asserts only that a function was called.

Test contract rule: the intent of each test is the contract. Names and mechanics may adapt to the repository. Coverage may not be weakened to make an implementation pass.

Reference data sources:

- `libs/lab-data` — the administrator and five users, the five markets. Created by this step. The only source of fake data.
- `catalog/catalog.json` — empty. Negative cases for the validator are built in the test, in memory.
- `tests/expected-audit.json` — generated by `pnpm audit:update` from the registry on the day of the run.

### Unit (`pnpm test`)

| Test | Proves | Asserts |
| --- | --- | --- |
| `libs/config/src/environment.spec.ts` | AC12 | A missing `JWT_SECRET` or `INTERNAL_SERVICE_TOKEN` throws with the variable's name in the message. Port variables fall back to 3000, 3101, 3102, 3103. A port that is not a number is refused |
| `libs/config/src/loopback.spec.ts` | AC4, NFR-1 | `assertLoopbackListener` accepts `{ address: "127.0.0.1" }` and throws for `0.0.0.0`, `::` and a non-loopback address |
| `libs/http2/src/http2-fetch.spec.ts` | AC6, AC7 | Against a local `http2.createServer` on an ephemeral port: status, headers and body come back; a `POST` body arrives; an abort rejects the call |
| `libs/http2/src/service-client.spec.ts` | AC6 | A fetcher that does not answer within the timeout throws `ServiceUnavailableException`; the transport of a service comes from the registry |
| `libs/internal-auth/src/auth-guard.spec.ts` | AC5, AC8 | A table of cases through the guards with a fabricated context: no token, expired token, a token signed with another algorithm, a valid token, `@Public()`, `@Roles("ADMIN")` with a `USER` token, the service-token check with a wrong and the right value |
| `libs/lab-data/src/lab-data.spec.ts` | AC10 | Six users with unique identifiers and emails; one `ADMIN`; five markets; every starting price is a decimal string |
| `libs/graphql/src/scalars.spec.ts` | AC6 | `Decimal` and `DateTime` serialise to strings and refuse values they cannot round-trip; `JSON` accepts an object; the limit defaults to 50, is capped at 200 and never below 1 |
| `apps/*/src/**/*.spec.ts` | AC3 | One per application, on the feature module's service with a fabricated repository: a found record, a record that is not there |
| `scripts/start.spec.ts` | AC12, AC15 | `generateRunSecrets()` returns two different 64-character hex strings, different on every call. `nextStartupStep` advances backends → gateway → ready and never skips the health wait |
| `scripts/check-scenarios.spec.ts` | AC13 | The three rejections of AC13; the committed catalogue passes; the scanner export carries one `expectedFinding: true` row and one `false` row per counterpart |
| `scripts/check-audit.spec.ts` | AC13 | A new advisory is added by an update; an advisory that disappears is refused unless named in `--retire`; identical output passes |
| `tests/manifests.spec.ts` | AC1, INVARIANT 2 | Every dependency is exact or `workspace:`; no telemetry or deployment package; `packageManager` is `pnpm@12.23.0`; every workspace sets `"type": "module"`; `apps/accounts` has no ORM package |

`libs/testing` is proven by every integration and end-to-end file. It has no unit test of its own, by design: a test of a test helper asserts nothing a reader cares about.

### Integration (`pnpm test:int`)

| Test | Proves | Asserts |
| --- | --- | --- |
| `apps/accounts/test/app.int-spec.ts` | AC4, AC5, AC16(b) | The service starts on `127.0.0.1:3101` with a `mongod` it started itself. Health. `user(id)` for the three callers. `GET /internal/users` for the three callers. A record written through a repository is read back with its fixed string identifier |
| `apps/accounts/test/schema.int-spec.ts` | AC16(a) | The generated schema file declares `type User @key(fields: "id")` and `scalar Decimal` |
| `apps/trading/test/app.int-spec.ts` | AC4, AC16(c) | The service starts on `127.0.0.1:3102` with a `mysqld` it started itself. Health. `orders` returns the seeded orders with `user { id }` |
| `apps/notifications/test/app.int-spec.ts` | AC4 | The service starts on `127.0.0.1:3103` with SQLite in memory. Health. `announcements` returns the seeded announcement |
| `apps/gateway/test/lab.int-spec.ts` | AC10 | Through `app.inject()`, with the internal client replaced by `vi.fn()`: health merges what the three services answered; reset reports a status per service; one refusal is reported by that service's name |

Each of the three backend files also proves the stop: the database footprint is taken before the start and compared after `app.close()`.

### End to end (`pnpm test:e2e`)

| Test | Proves | Asserts |
| --- | --- | --- |
| `tests/e2e/graph.e2e-spec.ts` | AC6, AC8 | One query with fields from the three services. An order's `user { id email }`. The token forwarded |
| `tests/e2e/transport.e2e-spec.ts` | AC7 | The protocols the four listeners recorded |
| `tests/e2e/lab.e2e-spec.ts` | AC9, AC10 | The shape of health. A changed row is back after reset, with its identifier |

`tests/e2e/global-setup.ts` proves AC11: it takes the footprint before the start and compares it after the stop.

### Newman (`pnpm test:api`)

`postman/vuln-nestjs.postman_collection.json` holds the requests of the Step 1 surface: health, reset, one query through the gateway. Each carries a test script that asserts its marker. Later steps add a folder per service and a request per scenario.

### Manual verification

- `pnpm start`, a request by hand, Ctrl-C, then the check that no database process remains (AC11, AC15). Recorded in the pull request.
- The two lint violations of AC2, each run once and removed.

### Existing coverage intentionally reused

None. Nothing existed.

---
