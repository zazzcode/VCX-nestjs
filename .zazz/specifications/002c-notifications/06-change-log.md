# 002c-notifications, part 6 — change log

*Section 13 of the specification's [index](README.md).*

## 13. Implementation And Review Change Log

Accepted steering, QA/UAT findings, PR review feedback, or implementation-discovered issues that change the contract must update the affected sections above in place. This section records the audit trail; the current contract lives in the body of the specification.

### 2026-11-27 — The JSON body middleware is made the service's real parser

**Source.** The two-axis review of 2026-11-27 (standards axis, first finding): `JsonBodyMiddleware` was registered for five `/internal` routes but parsed nothing, because neither `main.ts` nor `startService` passed `bodyParser: false` and Nest's default parser parsed every JSON body first. The lead's `c6bd2cc` added `ServiceOptions.applicationOptions` so a test can create the application with the options its process uses; this entry closes the finding on top of it.

**Changed sections.** [D-8](02-decisions-and-rules.md#d-8--the-json-body-parser-is-a-nestjs-middleware-class-registered-in-a-module); this entry.

**Summary.**

- **The middleware is the parser now.** `main.ts` and `apps/notifications/test/support/service.ts` — the one place every test of this service starts it from, all thirteen files routed through it — create the application with `bodyParser: false`. `AppModule` registers `JsonBodyMiddleware` for every route that receives a JSON body: the six `POST /internal/*` routes that take a `@Body()` (the five it had, plus `internal/announcements/send`, which the review found parsing through the default parser) and `graphql`. The explicit list was chosen over every route: each name is a route that takes a JSON body, and `POST /internal/lab/reset`, the one other `POST`, takes none.
- **The GraphQL fact, corrected.** GraphQL does not parse its own body: with the default parser off and `graphql` unlisted, `POST /graphql` answers 400 "POST body missing" (the lead's measurement, and 65 failing tests here). Apollo reads what the framework parsed. The two comments that said otherwise — `json-body.middleware.ts` and `app.module.ts` — now say what is true.
- **The proof, as built.** Before the change, deleting the middleware's registration left all 84 integration tests green: the middleware was inert. After it, the same deletion fails 65 of 84 (exit 1), among them "POST /internal/webhooks/test makes one guarded delivery, its JSON body parsed by the middleware" (`test/functional.int-spec.ts`), which is AC10's evidence; with the registration back, all 84 pass (exit 0).
- **No route needs a body type other than JSON.** `POST /internal/lab/reset` takes no body, and under Newman (`pnpm test:api` on ports 4300 to 4312, exit 0) every REST and GraphQL request of the collection parsed.

### 2026-11-27 — The build's deviations, recorded at the finish

**Source.** The build itself, on `phase-2c-notifications` through pull request #5 and on `phase-2c-notifications-finish` after it, and the Project Owner's direction of 2026-11-27 on documentation.

**Changed sections.** [D-9](02-decisions-and-rules.md#d-9--proto-003-is-proved-where-the-write-lands-the-rows-own-prototype); [D-10](02-decisions-and-rules.md#d-10--os-002s-payload-is-a-file-url-curl-is-made-to-read); [§7](03-criteria-and-tests.md#7-test-strategy), the PROTO-003 assertion row and both OS-002 rows; [D-12](02-decisions-and-rules.md#d-12--one-documentation-module-per-family) and the documentation half of [AC12](03-criteria-and-tests.md#6-acceptance-criteria); [AC14](03-criteria-and-tests.md#6-acceptance-criteria); [OQ-3](05-completion-and-prompt.md#10-open-questions); this entry.

**Summary.**

- **D-10, OS-002's payload.** The integration test's payload is not `-K<file>` but a `file://` URL naming a marker file the test writes under a temporary directory: the CI runner's curl (ubuntu) refuses `-K<file>` outright, while `file://` names a path the caller chose whose content curl returns, which is the same gain. The Postman request keeps `-h`, as D-10 says. `os.md` was re-verified against the new payload.
- **D-9, PROTO-003's second proof.** The GraphQL-runtime observation D-9 predicted — an omitted input field read off the polluted prototype — does not hold for this sink: `dot-prop` 4.1.0 walks the row's own prototype chain, so `__proto__.webhook` pollutes `UserSettingsEntity.prototype`, not `Object.prototype`, and a plain input object inherits nothing from it. As built, the exploit's proof is the in-process read of `UserSettingsEntity.prototype.webhook`, the row's own field unmoved, and a plain object unaffected; the deeper path `__proto__.__proto__.webhook` does reach `Object.prototype` and is observable from outside (the process's own validation then fails), which `proto.md` documents. The test still deletes the written property between cases.
- **D-12 and AC12, one module per family.** Seven modules, not ten-plus-three: `ssrf.md`, `os.md`, `deser.md`, `xss.md` were joined with the accounts scenarios of their families when `accounts` merged; `proto.md` and `access.md` are joined the same way in this branch's commits; `inject.md` is new and names `INJECT-001`'s home (`trading-inject.md`) rather than duplicating it. No module for the pins: `dependencies.md`, shared, holds SCA-003, SCA-004 and SCA-006.
- **AC14, ten entries, not thirteen.** The catalogue file holds the ten scenarios; the pins carry no entry, their advisories being the audit snapshot's rows.
- **The six safe operations not built**, as [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not) records: `deliveries` and `User.deliveries` (GraphQL), `updateNotificationSettings`, `importAlerts` (GraphQL), `GET /internal/announcements` and `POST /internal/announcements`. `GET /internal/deliveries` is built in their place. 9 vulnerable operations, 16 protected counterparts, 6 other safe operations, 22 safe in all, 10 scenarios: AC17's counts hold.
- **OQ-4 and OQ-6, as phase 5 found them.** The collection reaches this service at `{{notificationsUrl}}`, its own HTTP/1.1 address, as the existing requests of the merged part already did; no relay is needed for it. INJECT-002's request asserts the label stored as it was sent, its newline in it, as OQ-6 defaulted; the module shows the forged line in a lab started by hand.
- **D-13 held.** `alertsOf` is built as typed, `[Alert!]!`, with no webhook URL field added to `Alert`.

### 2026-11-27 — The service is finished on a second branch, cut from `main`

**Source.** The Project Owner merged pull request #5 at 17:37 on 2026-11-27, unfinished, and its remote branch was deleted. The lead agent cut `phase-2c-notifications-finish` from `main` (`2bfd51c`) at 17:49 for this session to finish the service on, with a new draft pull request against `main`.

**Changed sections.** None in the body; this entry. The branch named in the header and in [§5](02-decisions-and-rules.md#5-agent-implementation-rules) is read as `phase-2c-notifications-finish`, and the scope check of [AC16](03-criteria-and-tests.md#6-acceptance-criteria) is read against `origin/main` (`git diff origin/main...HEAD --name-only`), not against `421d2a4`, which [§3](01-reading-and-scope.md#3-scope) names: `main` now holds the files of trading and accounts beside this service's, and theirs are not this branch's to touch.

**Summary.** Eight of the ten scenarios were merged through #5 with the safe baseline, the store, the seed, the outbound guard, the signed client, the evaluation, three pins and their advisories. The rest of the service — INJECT-002, ACCESS-006, `test/pins.int-spec.ts`, `test/stop.int-spec.ts`, the documentation modules `proto.md`, `inject.md` and ACCESS-006 in `access.md`, the Postman requests and catalogue entries of PROTO, INJECT and ACCESS, this change log, the pull request body and the report — is delivered on `phase-2c-notifications-finish`.

### 2026-11-27 — The specification revised before the build, on three points

**Source.** The lead agent's brief for this session, carrying [ADR-013](../../architecture/decisions/ADR-013-counterpart-and-one-and-a-half-safe-per-vulnerable.md) (decided 2026-11-27, after this specification was drafted), the application's name, and the order the pins are installed in.

**Changed sections.** The header's feature line; [§2, invariant 4](01-reading-and-scope.md#2-invariants); [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not); [D-6](02-decisions-and-rules.md#d-6--the-signature-key-is-derived-from-the-runs-jwt_secret); [AC5](03-criteria-and-tests.md#6-acceptance-criteria); [D-14](02-decisions-and-rules.md#d-14--each-pin-arrives-with-the-first-scenario-family-that-reaches-it); the phases of [§8](04-execution-sequence.md#8-tdd-entry-point--prescriptive-execution-sequence).

**Summary.** Invariant 4 and D-2 were written to the decision of 2026-11-26 ("no safe operation exists for a ratio") and now say what ADR-013 says: every vulnerable operation keeps its protected counterpart, the lab keeps about one and a half safe operations for every vulnerable one, and where the two disagree the counterpart is built and the ratio gives way. The counts do not change: 16 counterparts, 6 other safe operations a flow, a test or a scenario needs, 22 safe in all, 9 vulnerable, 10 scenarios. The application is named VCX, not by its old name: the header, the signature header (`X-VCX-Signature`) and the key derivation text (`vcx/webhook-signature`) of D-6 and AC5. The three pins are installed one at a time, each in the commit of the first scenario family that reaches it ([D-14](02-decisions-and-rules.md#d-14--each-pin-arrives-with-the-first-scenario-family-that-reaches-it)), not together after this specification.

### 2026-11-26 22:15 EST — The safe operations of the service specification, and which are built

**Source.** The Project Owner's decision of 2026-11-26, carried by the lead agent's brief for Step 2 and by invariant 4 of `AGENTS.md`: fewer safe routes, and each service specification records which it left out.

**Changed sections.** The count in [§0](README.md#0-capability); [§2, invariant 4](01-reading-and-scope.md#2-invariants); [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not); [AC17](03-criteria-and-tests.md#6-acceptance-criteria); the reference-data note of [§7](03-criteria-and-tests.md#7-test-strategy).

**Rationale.** The service specification was designed with 29 safe operations for a ratio. Six of them are nobody's counterpart and serve no flow, no test and no scenario; two of the reads it offers cannot show what the scenario tests must read, because the GraphQL `Delivery` type has no `responseBody`.

**Summary.** 22 safe operations are built: 16 protected counterparts and 6 others, each with the thing that needs it named in [D-2](02-decisions-and-rules.md#d-2--twenty-two-safe-operations-are-built-and-six-are-not). Six are not: `deliveries` and `User.deliveries` (GraphQL), `updateNotificationSettings`, `importAlerts` (GraphQL), `GET /internal/announcements` and `POST /internal/announcements`. `GET /internal/deliveries` is built in their place for what the suites must read. The service specification's count of 29 was itself one above its own tables ([OQ-2](05-completion-and-prompt.md#10-open-questions)): they list 28.

**Verification impact.** [AC17](03-criteria-and-tests.md#6-acceptance-criteria) counts the files. The gateway's pass-through for the three REST routes not built has no upstream; the lead agent removes it or asks for the routes in Step 3.

---

*End of specification. Implementation proceeds from this specification and the run log; no separate execution document is created.*
