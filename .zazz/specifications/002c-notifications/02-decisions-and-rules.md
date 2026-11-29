# 002c-notifications, part 2 — decisions and rules

*Sections 4 and 5 of the specification's [index](README.md).*

## Contents

- [4. Decisions](#4-decisions)
  - [D-1 — One attacker value, two targets, also where the shapes differ](#d-1--one-attacker-value-two-targets-also-where-the-shapes-differ)
  - [D-2 — Twenty-two safe operations are built, and six are not](#d-2--twenty-two-safe-operations-are-built-and-six-are-not)
  - [D-3 — One operation per file, on both sides](#d-3--one-operation-per-file-on-both-sides)
  - [D-4 — A listener the test starts stands in for "another service's internal endpoint"](#d-4--a-listener-the-test-starts-stands-in-for-another-services-internal-endpoint)
  - [D-5 — What a delivery record holds, and when a refusal is an error and when it is a record](#d-5--what-a-delivery-record-holds-and-when-a-refusal-is-an-error-and-when-it-is-a-record)
  - [D-6 — The signature key is derived from the run's `JWT_SECRET`](#d-6--the-signature-key-is-derived-from-the-runs-jwt_secret)
  - [D-7 — Templates and the notifier live outside `src/`, resolved from the module's own directory](#d-7--templates-and-the-notifier-live-outside-src-resolved-from-the-modules-own-directory)
  - [D-8 — The JSON body parser is a NestJS middleware class registered in a module](#d-8--the-json-body-parser-is-a-nestjs-middleware-class-registered-in-a-module)
  - [D-9 — PROTO-003 is proved where the write lands: the row's own prototype](#d-9--proto-003-is-proved-where-the-write-lands-the-rows-own-prototype)
  - [D-10 — OS-002's payload is a file URL curl is made to read](#d-10--os-002s-payload-is-a-file-url-curl-is-made-to-read)
  - [D-11 — The type declaration of `dot-prop` is local](#d-11--the-type-declaration-of-dot-prop-is-local)
  - [D-12 — One documentation module per family](#d-12--one-documentation-module-per-family)
  - [D-13 — `alertsOf` is built as typed, and the webhook URL it promises is flagged](#d-13--alertsof-is-built-as-typed-and-the-webhook-url-it-promises-is-flagged)
  - [D-14 — Each pin arrives with the first scenario family that reaches it](#d-14--each-pin-arrives-with-the-first-scenario-family-that-reaches-it)
- [5. Agent Implementation Rules](#5-agent-implementation-rules)
  - [Team Integration](#team-integration)
  - [Command Working Directory](#command-working-directory)
  - [Commit And Push](#commit-and-push)
  - [Ports](#ports)
  - [Scope Verification](#scope-verification)
  - [Autonomy Boundaries](#autonomy-boundaries)
  - [Run Log](#run-log)
  - [Execution Tracking](#execution-tracking)
  - [Lead Agent / Contributor Agent Coordination](#lead-agent--contributor-agent-coordination)
  - [Independent QA / Verification Agents](#independent-qa--verification-agents)
  - [Halt Conditions](#halt-conditions)

## 4. Decisions

Each answers "why this over the obvious alternative?"

### D-1 — One attacker value, two targets, also where the shapes differ

**Decision.** The "one payload" of a both-directions test is one attacker value, written once in the test and sent to the vulnerable operation and to each counterpart. Where a counterpart's input has the same shape, the payload object is the same object. Where it does not, the same value travels in the field of the counterpart that plays the same role: its free-text field, or the typed field the value claims to be. Each test says, in its assertion message, which field carried it.

**Why.** The testing strategy's example has two operations with identical arguments. This service's do not: `setWebhookUrl(url: String!)` faces `POST /internal/alerts/import`, which takes `json`; `createSmartAlert(expression: String!)` faces `createRuleAlert(rule: RuleInput!)`, which has no free-text field at all. Insisting on a byte-identical body would leave those counterparts untested, and sending a different value would test nothing. The rule above keeps what the pattern is for: the counterpart meets the same attack and stays inert.

### D-2 — Twenty-two safe operations are built, and six are not

**Decision.** Every protected counterpart is built: sixteen operations, plus the logging interceptor that is the second technique of INJECT-002. Six more safe operations are built because something needs them. The other six in the service specification are not built.

| Safe operation | Built | What needs it |
| --- | --- | --- |
| `alerts`, `createAlert`, `createRuleAlert`, `setWebhookUrl`, `registerWebhook`, `setChannel`, `setChannels`, `previewWebhook`, `broadcastAnnouncement`, `User.alerts` | Yes | Protected counterparts of the ten scenarios |
| `POST /internal/alerts/import`, `…/import-url`, `POST /internal/webhooks/test`, `POST /internal/announcements/notify`, `GET /internal/announcements/:id`, `…/:id/page` | Yes | Protected counterparts of the ten scenarios |
| `announcements` | Yes | Already in the skeleton. The lead agent's integration test and Postman request call it |
| `evaluateAlerts` | Yes | FR-5.3. It is where DESER-002 runs, and SSRF-001's second counterpart is refused in it |
| `deleteAlert` | Yes | FR-5.1 ("creates, lists and deletes"). It is the own-data operation by `id` that the authorization suite needs |
| `User.webhookUrl` | Yes | SSRF-001's first counterpart is proved by the saved URL being unchanged, which needs a read |
| `User.notificationSettings` | Yes | The only read of the channels. The functional suite proves the seeded settings through it |
| `GET /internal/deliveries` | Yes | Returns the whole record, `responseBody` included. OS-001 and DESER-003 are proved by what the notifier printed, which the GraphQL `Delivery` type does not carry |
| `deliveries` (GraphQL), `User.deliveries` | No | The GraphQL `Delivery` type has no `responseBody`, so neither could show what the suites need to read. Every operation that records a delivery returns it, and [AC13](03-criteria-and-tests.md#6-acceptance-criteria) is met by the REST read |
| `updateNotificationSettings` | No | The same technique as `setChannels`, a typed input. No scenario names it and no flow needs a second one |
| `importAlerts` (GraphQL) | No | The GraphQL twin of `POST /internal/alerts/import`, which is the counterpart SSRF-003 names. No scenario or flow calls the other |
| `GET /internal/announcements` | No | `announcements` (GraphQL) lists them. No scenario or test needs the REST list |
| `POST /internal/announcements` | No | A REST create that sends through `execFile`: `broadcastAnnouncement` does the same and is the counterpart both scenarios name. XSS-001's setup uses `broadcastAnnouncement` |

**Why.** [ADR-013](../../architecture/decisions/ADR-013-counterpart-and-one-and-a-half-safe-per-vulnerable.md) fixed the ratio at about one and a half safe operations for every vulnerable one: for this service's nine, about 14. The sixteen protected counterparts alone are above that, so all of them are built and the ratio gives way — the evidence for a scenario outranks the number. Of the safe operations that are nobody's counterpart, the most needed are built first; the test applied to each is the one the lead agent gave: a flow, a test or a scenario. Six of the service specification's 28 safe operations serve no flow, test or scenario, and are not built; [D-2](#d-2--twenty-two-safe-operations-are-built-and-six-are-not) records each. The four `User` fields and the two delivery reads are the only places the rule needed thought, and the table gives the reason for each.

### D-3 — One operation per file, on both sides

**Decision.** Every protected counterpart and every vulnerable operation is in a file of its own, named for its feature. They share services and repositories.

**Why.** The catalogue hashes each registered file and says, per file, whether a scanner must report it. The false-positive claim of a counterpart is a claim about its *file*: with two counterparts in one file, a finding against either is scored against both, and one changed line re-hashes two claims. One operation per file makes each claim exactly as wide as the operation. ADR-008 asks this of the vulnerable side already.

### D-4 — A listener the test starts stands in for "another service's internal endpoint"

**Decision.** In this service's own tests, the address a request-forgery payload points at is served by a listener the test starts on `127.0.0.1`, on a port the system assigns, answering `/internal/health` with a body that carries the marker. The test checks that the port is not 4010.

**Why.** The service specification's marker is a request to `http://127.0.0.1:3102/internal/health`. Three things rule that address out of this service's tests: no other service runs in them (FR-9.2, ADR-010); port 3102 is the trading builder's test port on this shared machine; and that listener speaks HTTP/2 cleartext, which this service's HTTP/1.1 client cannot talk to ([OQ-4](05-completion-and-prompt.md#10-open-questions)). A stand-in keeps the proof honest: the test observes the request arrive and reads the marker in what came back. The real addresses are used where they exist, in the Postman collection, under the whole lab.

### D-5 — What a delivery record holds, and when a refusal is an error and when it is a record

**Decision.** A delivery is made in one of three ways, and the record says what happened in each.

| Made by | Used by | `status` | `responseBody` | `lastError` |
| --- | --- | --- | --- | --- |
| An HTTP client through the outbound guard | `previewWebhook`, `POST /internal/webhooks/test`, `evaluateAlerts`, `POST /internal/announcements/notify` | `DELIVERED` on a 2xx, `FAILED` otherwise | The answer's body | The guard's reason, the answer's status, or why it could not be reached |
| An HTTP client with no guard | `testWebhook`, `POST /internal/alerts/fetch` | The same | The answer's body | The same |
| The notifier command | `broadcastAnnouncement`, `POST /internal/announcements/send` | `DELIVERED` when the command exits 0 | What it printed | What it printed on stderr |

The outbound guard refuses in one of two places, and the record follows the place. At save time (`setWebhookUrl`) the refusal is an error, `BAD_USER_INPUT` with the guard's reason. At send time (`registerWebhook`, `previewWebhook`, `import-url`, `webhooks/test`, `evaluateAlerts`) nothing is sent and the delivery is recorded `FAILED`, with the guard's reason in `lastError`. A REST route answers 400 with the same reason.

**Why.** "The delivery attempt is recorded, whatever happened" is the service specification's rule for an alert. Applying it to every delivery gives each of the four scenarios whose marker is read from a delivery record one place to read it from, with or without a receiver: the whole lab starts none on 4010 ([OQ-7](05-completion-and-prompt.md#10-open-questions)). The alternative, raising on every refusal, would leave SSRF-001's second counterpart with nothing to show: its whole claim is "refused at *delivery* time".

### D-6 — The signature key is derived from the run's `JWT_SECRET`

**Decision.** `X-VCX-Signature` is `sha256=<hex>`, the HMAC-SHA256 of the raw body under a key derived once at start: the HMAC-SHA256 of the text `vcx/webhook-signature` under `JWT_SECRET`.

**Why.** The service specification fixes the header and the algorithm, not the key. A new required variable would change the launcher, which is shared and makes exactly two secrets; an optional one with a default would be a hard-coded secret, which is a scenario of another service, not a pattern of this baseline. Using the session secret directly would make one key protect two things. A derived key needs nothing new, is generated per run, and is in no source file.

### D-7 — Templates and the notifier live outside `src/`, resolved from the module's own directory

**Decision.** `apps/notifications/views/*.ejs` and `apps/notifications/scripts/notify.js`. A module finds them by `import.meta.dirname`: from `src/<module>/` and from `dist/<module>/` the relative path is the same.

**Why.** The build emits JavaScript and nothing else. Templates inside `src/` would need an asset-copy step in `nest-cli.json` for the built service and a different path for a test, which runs from the source. One location outside `src/` serves `main.ts`, a test's application and the launcher with the same code.

### D-8 — The JSON body parser is a NestJS middleware class registered in a module

**Decision.** `JsonBodyMiddleware implements NestMiddleware`, which runs `express.json()`. The application is created with `bodyParser: false` — in `main.ts` for the process, and in `test/support/service.ts`, the one place every test of this service starts it from — and `AppModule` applies the middleware with a `MiddlewareConsumer` to every route that receives a JSON body: the six `POST /internal/*` routes that take a `@Body()` (`alerts/import`, `alerts/import-url`, `alerts/fetch`, `webhooks/test`, `announcements/notify`, `announcements/send`) and `POST /graphql`. GraphQL does not parse its own body: Apollo reads what the framework parsed.

**Why.** `main.ts` is not what a test runs: `startService` creates the application from the module, so the two must agree on the options. `app.use(express.json())` in `main.ts` would leave every REST test parsing bodies through Nest's default parser and the built service through another line of code. The same failure sits one level deeper: with the default parser on, the middleware class is inert — Nest parses every JSON body first, whatever the `MiddlewareConsumer` lists — and the review of 2026-11-27 proved it was (with the registration deleted, all 84 integration tests stayed green). Turning the default parser off at both creation sites is what gives the middleware the job, and the proof runs both ways: with it off, deleting the registration fails 65 of the 84, the functional suite's `webhooks/test` case among them. A middleware class is also one of the three Express idioms the service exists to show (ADR-006), and it is the one with a job to do.

### D-9 — PROTO-003 is proved where the write lands: the row's own prototype

**Decision.** The exploit assertion reads the prototype in the test process, where the service runs: after `setChannelByPath(path: "__proto__.webhook", enabled: true)`, `UserSettingsEntity.prototype.webhook` is `true` — the write walked off the row onto the prototype every settings entity inherits from — while Alice's own settings still answer `webhook: false` and a plain object (`({}).webhook`) is unaffected. The test deletes the property again before the next test.

**Why.** The GraphQL type of the operation cannot show a property of a prototype, and a Postman script cannot read the service's memory. The second, outside proof this decision was drafted around — `setChannels(input: { email: false })` answering `webhook: true`, because the GraphQL runtime was expected to read an omitted input field off the polluted prototype — does not hold for this sink: `dot-prop` 4.1.0 walks the row's own prototype chain, so `__proto__.webhook` pollutes `UserSettingsEntity.prototype`, not `Object.prototype`, and a plain input object inherits nothing from it. What the prototype read shows is the honest shape of the flaw as built: every settings entity inherits the channel, no row's own field was written, and the typed counterparts refuse the same value (`BAD_USER_INPUT`, the enum naming `ChannelName` and the input naming `path`) with both prototypes clean. The deeper path `__proto__.__proto__.webhook` does reach `Object.prototype` and is observable from outside; `proto.md` documents that reproduction. Deleting the property afterwards is hygiene for the tests that follow, not a fix: the operation still pollutes.

### D-10 — OS-002's payload is a file URL curl is made to read

**Decision.** In the integration test the payload is `file://<file>`, where `<file>` is a file the test creates under a temporary directory it makes and removes, holding one line, `zazzles-lab-marker`. In the Postman request it is `-h`.

**Why.** `execFile('curl', [url])` gives the caller exactly one argument. Checked on this machine on 2026-11-26: `-o<file>` with no URL writes nothing (curl exits 2 before any transfer), `--long=value` is refused by the installed curl, and `-K<file>` (the short form of `--config`, which the service specification names) makes curl read the file and print each of its lines on stderr, so the file's content comes back in `lastError`. On the CI runner's curl (ubuntu) `-K<file>` is refused outright, so the build moved to `file://<file>`: a URL naming a path the caller chose whose content curl returns, which is the same gain — a file was read at a path the caller named — without depending on how the installed curl parses a flag. A Postman script cannot create a file, so its payload is `-h`: curl prints its own usage instead of asking for any URL, which shows the string was taken as an option. The alternative, `-o`, demonstrates nothing with one argument.

### D-11 — The type declaration of `dot-prop` is local

**Decision.** `apps/notifications/src/config/dot-prop.d.ts` declares the four functions the service calls. No `@types/dot-prop`.

**Why.** `dot-prop` 4.1.0 ships no types. One more package, for four one-line declarations, is another entry in the lockfile and in every audit; the lead agent's command for the pins names three packages and this keeps it at three.

### D-12 — One documentation module per family

**Decision.** `docs/vulnerabilities/<family>.md`: `ssrf.md`, `os.md`, `deser.md`, `xss.md`, `proto.md`, `inject.md`, `access.md`. Each scenario under its family holds the five titled sections the [index](../../../docs/vulnerabilities/index.md#how-each-scenario-is-documented) promises. The three pins have no module of their own: they are SCA-003, SCA-004 and SCA-006 in the shared [dependencies.md](../../../docs/vulnerabilities/dependencies.md), which the lead agent owns.

**Why.** Decided by the Project Owner on 2026-11-27, replacing the module-per-scenario this specification drafted (four builders writing one directory at once made per-scenario files look safer, but the merge of `accounts` into `main` joined three of the families into one module each anyway, and the owner directed the same shape for the rest). A family another service also has is one module; each service's introduction sits under its own lead-in, and the scenarios follow the order of their IDs. This replaces D-12 as drafted and the documentation half of [AC12](03-criteria-and-tests.md#6-acceptance-criteria).

### D-13 — `alertsOf` is built as typed, and the webhook URL it promises is flagged

**Decision.** `alertsOf(userId: ID!): [Alert!]!` returns the named user's alerts. No field is added to `Alert`.

**Why.** The service specification's row says the operation answers "any user's alerts, and its webhook URL", and types the answer `[Alert!]!`, which has no field for a URL. Adding one changes a type the gateway composes, which is the Deliverable Owner's call ([OQ-1](05-completion-and-prompt.md#10-open-questions)). Built as typed, the scenario is whole in what it gains, another user's alerts, and one line of the resolver file away from the rest if the answer is yes.

### D-14 — Each pin arrives with the first scenario family that reaches it

**Decision.** The three pins are installed one at a time, each in the commit of the first scenario family whose code reaches it, never all at the start: `node-fetch` 2.6.6 with SSRF (`testWebhook` posts through the client with no guard), `ejs` 3.1.6 with DESER (`ejs.render` compiles the caller's body), `dot-prop` 4.1.0 with PROTO (`set` walks the caller's path). `pnpm audit:update` follows each install, so the snapshot never disagrees with the manifest in a commit. The safe baseline runs on the skeleton's current versions (`node-fetch` 2.7.0, `ejs` 3.1.10); the swap is part of the family's commit.

**Why.** The lead agent's order of work for this session: a pin lands with the code that reaches it, its test and its documentation, and the safe baseline stands on its own before any vulnerable operation is written. One pull request is one change; the commits inside it only have to come in an order a reviewer can follow.

---

## 5. Agent Implementation Rules

These rules apply throughout implementation.

### Team Integration

Commit and push only to `phase-2c-notifications`. Do not merge, to `phase-1-foundation` or anywhere else. Never commit to the base.

### Command Working Directory

Every command runs from the worktree, `/Users/michael/Dev/zazzcode/vuln-nestjs-wt/notifications`. Nothing is run in `/Users/michael/Dev/zazzcode/vuln-nestjs` or in the other three worktrees.

### Commit And Push

Commit and push after each step of [§8](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence). Each commit is green on its own, its message follows Conventional Commits with `notifications` as the scope, and its body says why. No large change is left uncommitted.

### Ports

This machine is shared with three other builders.

- Run only what is this service's: `pnpm --filter @zazzles/exchange-notifications test` and `… test:int`, `pnpm lint`, `pnpm format:check`, `pnpm build`.
- Never the root `pnpm test:int`, `pnpm test:e2e`, `pnpm test:api` or `pnpm start` on the default ports.
- To run the whole lab or `pnpm test:api`: `GATEWAY_PORT=4300 ACCOUNTS_PORT=4301 TRADING_PORT=4302 NOTIFICATIONS_PORT=4303 ACCOUNTS_RELAY_PORT=4311 TRADING_RELAY_PORT=4312`, and stop it afterwards.
- This service's integration tests use 3103 and 4010, and nothing else that is fixed.

### Scope Verification

`git diff --stat 421d2a4..HEAD` lists exactly the paths of [§3](01-reading-and-scope.md#3-scope), with `pnpm-lock.yaml` and `tests/expected-audit.json` among them and nothing else outside.

### Autonomy Boundaries

Hard constraints:

- Scope in [§3](01-reading-and-scope.md#3-scope).
- One pull request.
- The invariants in [§2](01-reading-and-scope.md#2-invariants).
- The service specification's names, callers and GraphQL types.
- Acceptance criteria in [§6](03-criteria-and-tests.md#6-acceptance-criteria).
- Halt conditions below.

Adaptive guidance:

- File names inside the service, helper names, the bodies of the skeletons in [§8](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence).
- How a test captures a log line and how a Postman request prepares its state.
- The wording of the guard's reasons, as long as a test's expression matches it.

A mechanism this specification relies on and has not run yet is marked "to confirm" in [§8](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence). If it does not hold, take the nearest alternative that keeps the acceptance criterion true, and record it in [§13](06-change-log.md#13-implementation-and-review-change-log).

### Run Log

Maintain `.zazz/ephemeral/002c-notifications-run-log.md`. Append after each open-question resolution, phase completion, deviation and load-bearing failure. Never rewrite an entry.

### Execution Tracking

The run log, the pull request and the report are the record.

- **Authoritative record:** the pull request, with its acceptance-criteria checklist.
- **Fallback:** `.zazz/ephemeral/002c-notifications-report.md`.

### Lead Agent / Contributor Agent Coordination

One Contributor Agent, working alone in the worktree named above. The lead agent integrates in Step 3 and owns every shared file.

| Phase / task | Responsible agent | Allowed scope | Required evidence |
| --- | --- | --- | --- |
| [§8](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence), phases 0 to 6 | Contributor Agent | [§3](01-reading-and-scope.md#3-scope) | Exit codes in the run log and the report; the catalogue file |
| Adding the catalogue entries and re-snapshotting | Lead Agent | `catalog/`, `tests/` | After this branch is reported |

### Independent QA / Verification Agents

The specification asks for one fresh-context verifier after the definition of done is met. If the harness gives this session no way to dispatch one, the Contributor Agent runs the verifier's checklist itself against every acceptance criterion, says so in the run log and the report, and the lead agent dispatches the independent one.

### Halt Conditions

Stop and end the turn with the question if any of these occur:

1. Implementation needs a change outside [§3](01-reading-and-scope.md#3-scope), beyond the two command-made files.
2. Scope verification shows a file outside [§3](01-reading-and-scope.md#3-scope).
3. A change would break an invariant of `AGENTS.md`.
4. The service specification is wrong in a way that blocks an operation: two of its requirements conflict and no reading satisfies both, or an operation cannot be built as typed.
5. A pin does not install, or does not work in this service.
6. The same automated test fails three times in a row for a reason not understood.
7. Port 3103 or 4010 is in use by another builder when a test needs it, and it stays in use.

A gap that has a default is not a halt: resolve it by the default, record it in [§10](05-completion-and-prompt.md#10-open-questions) and [§13](06-change-log.md#13-implementation-and-review-change-log), and continue.

---
