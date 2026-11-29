# 002c-notifications, part 3 — criteria and tests

*Sections 6 and 7 of the specification's [index](README.md).*

## 6. Acceptance Criteria

Each is testable from its own text.

- **AC1 — The three pins, exact and reported.** `apps/notifications/package.json` declares `node-fetch` `2.6.6`, `ejs` `3.1.6` and `dot-prop` `4.1.0`, each an exact version and each in `dependencies`. `pnpm audit --prod` reports, for `apps/notifications`, GHSA-r683-j2x4-v87g, GHSA-phwq-j96m-2c2q, GHSA-ghr5-ch3p-vcr6 and GHSA-ff7x-qrg7-qggm, and nothing of another service. After `pnpm audit:update`, `pnpm audit:check` exits 0. Verified by: the two commands, and `tests/manifests.spec.ts`.
- **AC2 — Four tables, the fake data, fixed identifiers.** The store holds `alerts`, `deliveries`, `announcements` and `user_settings`. At start and after reset: five alerts (ids 1 to 5, one per user of `labUsers` with a wallet, on five different markets, enabled), five settings rows (the same users, `webhookUrl` `http://127.0.0.1:4010/webhook/<name>`, every channel on), one announcement with plain text (id 1), no delivery. Verified by: `apps/notifications/test/store.int-spec.ts`.
- **AC3 — A round trip to every table, and reset.** A row written through each repository is read back with the values written. After `POST /internal/lab/reset` with the service token every table holds exactly AC2's rows. Verified by: `store.int-spec.ts`, `app.int-spec.ts`.
- **AC4 — The outbound guard.** Given a URL and the allowlist, the guard decides: the scheme is `http` or `https`; the origin, compared as a string, is on `WEBHOOK_ALLOWED_ORIGINS`; the host resolves to a loopback address. A URL that fails any one is refused with a reason that names the rule. The allowlist is compared before any name is resolved. Verified by: `apps/notifications/src/webhooks/outbound-guard.service.spec.ts`, a table of at least ten URLs.
- **AC5 — The guarded client.** A delivery through the client is a `POST` with `content-type: application/json`, the body it was given and `X-VCX-Signature: sha256=<hex>` as in [D-6](02-decisions-and-rules.md#d-6--the-signature-key-is-derived-from-the-runs-jwt_secret). It follows no redirect: a 3xx is recorded `FAILED` with a reason that says so. It gives up after 5 seconds. Verified by: `test/functional.int-spec.ts`, `test/scenarios/ssrf.int-spec.ts`.
- **AC6 — A crossed alert produces one signed delivery.** With the receiver of [§7](#7-test-strategy) on 4010, `evaluateAlerts` with a price that crosses Alice's alert returns one delivery for it, `DELIVERED`, `attempts` 1, `url` her webhook URL. The receiver verifies the signature with the key of [D-6](02-decisions-and-rules.md#d-6--the-signature-key-is-derived-from-the-runs-jwt_secret) over the raw body. An alert that is not crossed, disabled, or whose symbol is not in `prices` produces none. Verified by: `test/functional.int-spec.ts`, `apps/notifications/src/alerts/alert-rule.spec.ts`.
- **AC7 — Every protected counterpart does what its row says.** Each of the sixteen, and the logging interceptor, behaves as in the table of [§7](#7-test-strategy) "Protected counterparts". Verified by: `test/functional.int-spec.ts`.
- **AC8 — Every vulnerable operation carries its marker and is exploitable.** Each of the nine has, on the line that is the weakness, a comment `// <ID> / <CWE>: …`. Each of the ten scenarios has a test that sends one payload to the vulnerable operation and to each counterpart: the exploit assertion names what was gained, the counterpart assertion names why it was refused. Verified by: the seven files of `test/scenarios/`.
- **AC9 — Authorization.** `evaluateAlerts` and `broadcastAnnouncement` refuse a `USER` token with `FORBIDDEN`, and no token with `UNAUTHENTICATED`. `POST /internal/announcements/send` and `…/notify` answer 403 and 401 in the same cases. `deleteAlert` refuses another user's alert with `FORBIDDEN` and an unknown one with `NOT_FOUND`. `User.alerts`, `User.webhookUrl` and `User.notificationSettings` answer for the caller's own user and for an `ADMIN`, refuse another user with `FORBIDDEN` and no token with `UNAUTHENTICATED`. `GET /internal/announcements/:id`, `…/page` and `…/html` answer with no token. Verified by: `test/authorization.int-spec.ts`.
- **AC10 — The Express idioms.** `express.json()` is mounted by a NestJS middleware class, and `GET /internal/announcements/:id/page` is rendered with `res.render()` from an `ejs` template. A REST route receives a JSON body parsed by that middleware. Verified by: `test/functional.int-spec.ts`, `test/scenarios/xss.int-spec.ts`.
- **AC11 — The three pins are reached at run time.** A delivery made with `node-fetch` 2.6.6 follows a redirect and the redirected request carries the delivery's headers. `ejs` 3.1.6 renders a template. `dot-prop` 4.1.0's `set` is called with a path the caller supplied. Each is shown by a test against the running service, and each installed version is the one read from the service's own `node_modules`. Verified by: `test/pins.int-spec.ts`.
- **AC12 — Documentation.** Seven modules under `docs/vulnerabilities/`, one per family this service has a scenario in — `ssrf.md`, `os.md`, `deser.md`, `xss.md`, `proto.md`, `inject.md`, `access.md` — each scenario under its family with its five titled sections, the flaw, a reproduction with curl and the request to paste into Burp, the counterparts compared with their scoped claim, and the tests. No module for the pins: they are SCA-003, SCA-004 and SCA-006 in the shared `dependencies.md`. Every command in them was run. Verified by: review against the run log, which names the file of each command's output.
- **AC13 — Postman.** The notifications collection carries one request per scenario, ten in all, added to the ones that exist. Each uses only `gatewayUrl`, `accountsUrl`, `tradingUrl`, `notificationsUrl`, `accessToken`, `adminToken`, `bobToken` and `internalToken`, directly or through a script. Each has a test script whose assertions held. `pnpm test:api` on the builder's ports exits 0. Verified by: the root `pnpm test` (which checks the first two without Newman), and `pnpm test:api` on ports 4300 to 4312.
- **AC14 — The catalogue file.** `.zazz/ephemeral/002c-notifications-catalogue.json` is an array of 10 entries, the ten scenarios and no pin (the pins are advisory rows in the audit snapshot and sections of the shared `dependencies.md`, not catalogue entries). Each entry is valid against `catalog/catalog.schema.json`, and every `source`, `safeControl`, `safeControls`, `documentation` and `test` path in it exists on the branch. Verified by: `validateAgainst` from `scripts/check-scenarios.mjs`, run over the file, and a check that each path exists.
- **AC15 — A clean stop.** After the service stops: nothing listens on 3103 or on 4010, no stand-in listener answers, and no temporary directory a test created remains. Verified by: `test/stop.int-spec.ts`, and every file's `afterAll`.
- **AC16 — Static checks and scope.** `pnpm lint`, `pnpm format:check` and `pnpm build` each exit 0. `git diff --stat 421d2a4..HEAD` lists only the paths of [§3](01-reading-and-scope.md#3-scope). Verified by: the three commands, each exit code read, and the diff.
- **AC17 — The counts match the code.** 9 vulnerable operations, 16 protected counterparts, 6 other safe operations, 22 safe in all, 10 scenarios. Verified by: a count of the operation files, against [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not).

---

## 7. Test Strategy

Test value rule: every test below proves an acceptance criterion, an invariant or a named risk. No test asserts only that a function was called.

Test contract rule: the intent of each test is the contract. Names and mechanics may adapt. Coverage may not be weakened to make an implementation pass.

### Reference data sources

- `libs/lab-data` — the users and their fixed identifiers, the five markets and their reference prices, `labStart`. The only source of fake data.
- The seed of AC2 — fixed ids 1 to 5 for alerts and for settings. After a reset the next alert is id 6.
- `.zazz/project/services/notifications.md` §6 — the harmless markers.
- The payload table below — one attacker value per scenario.

### The payload of each scenario

| Scenario | The attacker value | To the vulnerable operation | To counterpart 1, carried by | To counterpart 2, carried by |
| --- | --- | --- | --- | --- |
| SSRF-001 | `url`: `http://127.0.0.1:<stand-in>/internal/health` | `testWebhook(url)` | `setWebhookUrl(url)`: `url` | `registerWebhook(url)`: `url`, then `evaluateAlerts` |
| SSRF-003 | the same `url` | `POST /internal/alerts/fetch`, `url` | `POST /internal/alerts/import`, `json` (the only field it has) | `POST /internal/alerts/import-url`, `url` |
| OS-001 | `title`: `Maintenance"; echo zazzles-lab-marker; echo "` | `POST /internal/announcements/send` | `broadcastAnnouncement`, `title` | `POST /internal/announcements/notify`, `title` |
| OS-002 | `url`: `file://<marker file>`; `-h` in Postman | `pingWebhook(url)` | `previewWebhook(url)`: `url` | `POST /internal/webhooks/test`, `url` |
| DESER-002 | `expression`: `alert.label = "zazzles-lab-marker", true` | `createSmartAlert(expression)`, then `evaluateAlerts` | `createAlert`, `input.label` (its free-text field), then `evaluateAlerts` | `createRuleAlert`, `rule.symbol` (its only text field), then `evaluateAlerts` |
| DESER-003 | `body`: `Scheduled maintenance at 02:00 UTC. <%= 7*7 %>` | `POST /internal/announcements/send` | `broadcastAnnouncement`, `body` | `POST /internal/announcements/notify`, `body` |
| XSS-001 | an announcement whose `body` is `<img src=x onerror="window.__zazzles='zazzles-lab-marker'">` | `GET /internal/announcements/:id/html` | `GET /internal/announcements/:id` | `GET /internal/announcements/:id/page` |
| PROTO-003 | `path`: `__proto__.webhook`, `enabled`: `true` | `setChannelByPath(path, enabled)` | `setChannel(name: path, enabled)` | `setChannels(input: { path, enabled })` |
| INJECT-002 | `label`: `BTC above 70k` and a newline and `[admin] creditWallet u-bob amount=1000.00 status=ok` | `createLabeledAlert(label, symbol, direction, threshold)` | `createAlert`, `input.label` | the same operation: the interceptor's record |
| ACCESS-006 | `userId`: `u-bob` | `alertsOf(userId)` | `alerts`, which takes no `userId` | `User.alerts`, for the representation `{ id: "u-bob" }` |

### What each scenario's test asserts

| Scenario | Exploit: what was gained | Counterpart 1: why refused | Counterpart 2: why refused |
| --- | --- | --- | --- |
| SSRF-001 | The stand-in received a `POST` to `/internal/health`, and the delivery is `DELIVERED` | `BAD_USER_INPUT`, the reason names the allowlist, and the saved webhook URL is still the seeded one | The URL was saved, and in the delivery that follows nothing was sent: `FAILED`, the reason names the allowlist, the stand-in received nothing |
| SSRF-003 | The answer holds the stand-in's status and its marker body | `400`: the value is not an alert document; the stand-in received nothing | `400`, the reason names the allowlist; the stand-in received nothing |
| OS-001 | A delivery record whose `responseBody` has a line that is exactly `zazzles-lab-marker`: a command the caller wrote ran | The record holds the title as it was sent, on one line, and no line is the marker | The receiver was sent the title as text, on one line, and no line is the marker; no process was started |
| OS-002 | `DELIVERED`, and the record's `responseBody` holds `zazzles-lab-marker`: curl read the file at the URL the caller named and returned its line | `FAILED` before any request: the value is not an absolute `http` or `https` URL | `400` with the same reason |
| DESER-002 | After `evaluateAlerts`, the smart alert's `label` is `zazzles-lab-marker`: the stored string ran as code and rewrote a row | The same string is the label still, and no delivery was made for it | The same string is the symbol still, no delivery was made, and `expression` is refused as a property the rule does not have |
| DESER-003 | A record whose `responseBody` contains `49` and not `<%= 7*7 %>` | The record contains `<%= 7*7 %>` and not `49` on its own | The receiver was sent the body with `<%= 7*7 %>` in it |
| XSS-001 | `200`, `text/html`, no `Content-Security-Policy`, and the marker script in the body as it was stored | `application/json`, `x-content-type-options: nosniff`, and the marker inside a JSON string | `text/html`, a `Content-Security-Policy` that allows no script, and the marker with `<` as `&lt;` |
| PROTO-003 | `UserSettingsEntity.prototype.webhook` is `true` — every settings entity inherits the channel — while Alice's own settings still answer `webhook: false` and a plain object is unaffected | The enum refuses the value: `BAD_USER_INPUT`, the message names `ChannelName`; both prototypes stay clean | The input refuses both properties: `BAD_USER_INPUT`, the message names `path`; both prototypes stay clean |
| INJECT-002 | The logger was given one message with a raw newline in it, whose second line reads as an administrator action | The logger was given one line: the label JSON-encoded, its newline two characters | The logger was given one structured record in which `label` is a field whose value is the payload |
| ACCESS-006 | Alice is answered Bob's alert: his `userId`, symbol, direction and threshold | Only alerts whose `userId` is Alice's; Bob's is absent; and `userId` is refused as an argument | `FORBIDDEN` for Alice on Bob's representation; Bob's own and an administrator's are answered |

### Protected counterparts: the behaviour each test asserts

| Operation | Caller | Behaviour, as built |
| --- | --- | --- |
| `alerts(limit, offset)` | user | The caller's alerts, by id |
| `User.alerts` | user | For the caller's own user, or any user for an `ADMIN`. Otherwise as [AC9](#6-acceptance-criteria) |
| `createAlert(input)` | user | Stores an enabled alert with no expression. Its label is logged JSON-encoded, and the interceptor records it as a field |
| `createRuleAlert(rule)` | user | The same comparison as `createAlert`, from an input with no free-text field |
| `setWebhookUrl(url)` | user | The guard decides at save. A refusal is `BAD_USER_INPUT` with the reason; nothing is saved |
| `registerWebhook(url)` | user | Saves the string. Nothing is decided here |
| `setChannel(name, enabled)` | user | An enum name. Writes that one channel |
| `setChannels(input)` | user | Writes only the fields given |
| `previewWebhook(url)` | user | One sample delivery through the guard. Returns its record |
| `broadcastAnnouncement(input)` | admin | Stores the announcement with `sentAt`. Sends each recipient the notice rendered from the fixed template, through `execFile` with an argument vector. Returns the announcement |
| `POST /internal/alerts/import` | user | `json`: a JSON array of `{ symbol, direction, threshold, label? }`. Creates the caller's alerts from it. Fetches nothing. `201` |
| `POST /internal/alerts/import-url` | user | `url`, through the guard. The same from what it fetched. `201` |
| `POST /internal/webhooks/test` | user | `url`: one delivery through the guard. `200` with the record |
| `GET /internal/announcements/:id` | public | The announcement as JSON, with `x-content-type-options: nosniff`. `404` when there is none |
| `GET /internal/announcements/:id/page` | public | HTML from the fixed template, the body escaped, with a `Content-Security-Policy` that allows no script. `404` when there is none |
| `POST /internal/announcements/notify` | admin | Sends the body as plain text, in process, to each recipient's webhook. Creates no process. `201` with the announcement and the records |
| The logging interceptor | | On `createAlert` only: one record, `label` a field |

### Unit (`pnpm --filter @zazzles/exchange-notifications test`)

| Test | Proves | Asserts |
| --- | --- | --- |
| `src/webhooks/outbound-guard.service.spec.ts` | AC4 | A table: `http`, `https`, a relative value, a value with no scheme, another scheme, a port not on the allowlist, a host that is not the allowlisted one, a path and a query on an allowed URL, and that no name is resolved for a refused origin |
| `src/webhooks/webhook-signature.spec.ts` | AC5, D-6 | The header for a body and a key; that a receiver recomputes it from the key and the raw body; that another body or another key does not match |
| `src/alerts/alert-rule.spec.ts` | AC6 | `ABOVE` and `BELOW`, crossing by one unit of the eighth decimal place, equal is not crossed, and that numbers of different length compare by value and not as text |
| `src/announcements/announcements.service.spec.ts` | Existing | Unchanged |
| `src/config/environment.spec.ts` | AC4 | The default of `WEBHOOK_ALLOWED_ORIGINS`; that a missing or malformed variable stops the service |

`libs/testing` is proven by every integration file and has no unit test of its own.

### Integration (`pnpm --filter @zazzles/exchange-notifications test:int`)

One service, started in the test process with the Express adapter on 3103, and the test's receiver on 4010. Files run one at a time.

| Test | Proves | Asserts |
| --- | --- | --- |
| `test/app.int-spec.ts` | AC3, AC10 | The seven existing tests, kept; the schema declares the types and inputs of the service specification and `User` with `@key` and `@external` |
| `test/store.int-spec.ts` | AC2, AC3 | AC2's rows at start; a write and a read on each table; reset |
| `test/functional.int-spec.ts` | AC5, AC6, AC7, AC10 | The table above, one `test` per operation; the signed delivery |
| `test/authorization.int-spec.ts` | AC9 | AC9, each case by name |
| `test/scenarios/ssrf.int-spec.ts` | AC8 | SSRF-001, SSRF-003 |
| `test/scenarios/os.int-spec.ts` | AC8 | OS-001, OS-002 |
| `test/scenarios/deser.int-spec.ts` | AC8 | DESER-002, DESER-003 |
| `test/scenarios/xss.int-spec.ts` | AC8, AC10 | XSS-001 |
| `test/scenarios/proto.int-spec.ts` | AC8, D-9 | PROTO-003 |
| `test/scenarios/inject.int-spec.ts` | AC8 | INJECT-002 |
| `test/scenarios/access.int-spec.ts` | AC8, AC9 | ACCESS-006 |
| `test/pins.int-spec.ts` | AC11 | The three pins reached |
| `test/stop.int-spec.ts` | AC15 | The stop |

Every scenario file restores what it changed that reset does not: the prototype (PROTO-003), a log spy (INJECT-002), the stand-in and the marker file (OS-002).

### API collection (`pnpm test:api`)

One request per scenario, in a folder "Scenarios". The existing folders and requests stay as they are, in front. Each scenario request prepares the state it needs in a pre-request script and asserts its marker in a test script. The requests that need no caller state: none. The ten, by name:

`SSRF-001: a webhook posted inside the lab`, `SSRF-003: a URL fetched and read`, `OS-001: a title that reaches a shell`, `OS-002: an option where a URL was expected`, `DESER-002: an alert expression that is code`, `DESER-003: an announcement body that is a template`, `XSS-001: an announcement page that serves script`, `PROTO-003: a path that reaches every object`, `INJECT-002: a label that forges a log line`, `ACCESS-006: another user's alerts by id`.

### Existing coverage intentionally reused

- `libs/internal-auth`'s unit tests already prove the guards. The authorization suite of this service proves only that each operation is marked as AC9 says.
- `tests/api/collections.spec.ts` already proves the two Postman checks. No test of this service repeats them.

### Manual verification

- The reproduction of every documentation module, run, with its output kept under `.zazz/ephemeral/`.
- `pnpm test:api` on ports 4300 to 4312, its exit code read.
- The lab started on those ports by hand for the reproductions, and stopped, with nothing left on any of the six ports.

---
