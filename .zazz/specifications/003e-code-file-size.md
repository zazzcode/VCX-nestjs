# Code files under 400 lines — Deliverable Specification

**Worktree / branch:** `vuln-nestjs-wt/codefilesize` / `phase-3e-code-file-size`
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** after the package scope and the documents, before Step 5
**Deliverable:** every code file of the repository stays under about 400 lines and is organized by what it holds: the twelve files over the line are split — six test files of the services, the launcher and the scenario checker behind entries which keep their names, three specifications of scripts, and the trading seed's data — and a check of the repository fails from now on a document or a code file of 400 lines or more
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-28
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** one pull request, because the rule is one and its checker is one: a checker which passed on a tree with twelve files over the line would be a checker nobody trusts. The six test files are the bulk, and a test moved is a test which must be seen to fail on its flaw again — the same proof in each of the four services
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges
**Run log:** `.zazz/ephemeral/003e-code-file-size-run-log.md` in the worktree (ignored by Git) · **Execution tracking:** none. The pull request is the record
**Implementation coordination:** one Contributor Agent (`service-builder`, GLM 5.3), alone in its worktree, with this specification widening what is its own; the Lead Agent gates and reads the proofs; two Verifier Agents (`service-reviewer`), one per axis of `pr-review` · **Companion skills:** `pr-review`, `pr-builder`
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** The Project Owner's decision of about 17:00 on 2026-11-28: "File length … we should just manage code files sizes and keep organized", with the reason — a large single file is hard for a person to grasp, and it costs an agent its context. It is recorded in the handoff of 16:37 of that day, it stands in `AGENTS.md` since pull request #11, and the instruction of 17:43 was to take the handoff up.

**The base of the branch.** This specification is committed first, cut from `main` at `43bafec` on 2026-11-28, so that it can be read and overruled early. **The builder starts only once #11 (the package scope) and #12 (the documents) are merged and `main` is merged into this branch:** the files this deliverable splits then carry their final package names, and the checker of D-8 passes on the documents from its first run. The scope of the deliverable is `git diff origin/main...HEAD --name-only`.

---

## Contents

- [0. Capability](#0-capability)
- [1. Required reading](#1-required-reading)
- [2. Invariants](#2-invariants)
- [3. Scope](#3-scope)
  - [Approved review shape](#approved-review-shape)
  - [Strict scope constraint](#strict-scope-constraint)
  - [In scope](#in-scope)
  - [Out of scope](#out-of-scope)
- [4. Decisions](#4-decisions)
  - [D-1 — A test file over the line becomes files which each start the service themselves](#d-1--a-test-file-over-the-line-becomes-files-which-each-start-the-service-themselves)
  - [D-2 — A file of a split sits in a folder named for the suite, and is named for the operations it holds](#d-2--a-file-of-a-split-sits-in-a-folder-named-for-the-suite-and-is-named-for-the-operations-it-holds)
  - [D-3 — The launcher keeps its entry, and its parts are four modules](#d-3--the-launcher-keeps-its-entry-and-its-parts-are-four-modules)
  - [D-4 — The scenario checker keeps its entry, and its parts are four modules](#d-4--the-scenario-checker-keeps-its-entry-and-its-parts-are-four-modules)
  - [D-5 — The seed's data leaves its service by entity](#d-5--the-seeds-data-leaves-its-service-by-entity)
  - [D-6 — A specification of a script splits by the function under test](#d-6--a-specification-of-a-script-splits-by-the-function-under-test)
  - [D-7 — Nothing split that is under the line, and no helper invented for the split alone](#d-7--nothing-split-that-is-under-the-line-and-no-helper-invented-for-the-split-alone)
  - [D-8 — A check of the repository fails on a file over the line, from now on](#d-8--a-check-of-the-repository-fails-on-a-file-over-the-line-from-now-on)
  - [D-9 — Every path which names a file that moved follows, where it is not a record](#d-9--every-path-which-names-a-file-that-moved-follows-where-it-is-not-a-record)
- [5. Agent implementation rules](#5-agent-implementation-rules)
- [6. Acceptance criteria](#6-acceptance-criteria)
- [7. Test strategy](#7-test-strategy)
- [8. Execution sequence](#8-execution-sequence)
- [9. Definition of done](#9-definition-of-done)
- [10. Open questions](#10-open-questions)
- [11. Run log protocol](#11-run-log-protocol)
- [12. Agent implementation prompt](#12-agent-implementation-prompt)
- [13. Implementation and review changes](#13-implementation-and-review-changes)

## 0. Capability

After it, `pnpm size:check` exits 0: no document outside `.agents/skills/` and no code file is 400 lines or more. **Every test keeps its full name and its body, and every service runs the same tests as before** — the count per service and the list of names are compared before and after. The launcher and the scenario checker are folders of modules behind the entries every importer already uses, whose exported names do not change. The lab's seeded data is what it was. No flaw is touched, no assertion changes.

---

## 1. Required reading

- [AGENTS.md](../../AGENTS.md): the invariants — 1 and 7 above all; the shared-file rule, which section 3 widens for this deliverable; its repo-specific rules, the last of which is the rule of file size.
- [003d-documents-size.md](003d-documents-size.md): its D-6 and D-9 — the proofs by comparison, and the checker this deliverable owes.
- [testing-strategy.md](../architecture/testing-strategy.md): section 3, the scenario test in both directions — what a split must carry whole.
- [repository-layout.md](../architecture/repository-layout.md): the tree, which this deliverable changes under `apps/*/test/` and `scripts/`.
- The handoff of 2026-11-28 16:37 (`.zazz/ephemeral/services-build-HANDOFF-2026-11-28-163742.md` in the root checkout): its section "C — Code files sized and organized".

---

## 2. Invariants

- **INVARIANT 1 — Never "fix" a vulnerable operation.** A test file is reorganized; no operation is. Every exploit test is seen to fail on its flaw again after it moved (AC4).
- **INVARIANT 7 — Generated ground truth is never hand-edited.** The catalogue's `test` fields are rewritten by script; the three snapshots and the lockfile do not move.
- **INVARIANT 10 — Names in code stay neutral.** A file of a split is named for the operations it holds, never for a flaw.

---

## 3. Scope

### Approved review shape

One pull request.

### Strict scope constraint

Every file this deliverable changes, adds or removes is under `apps/<service>/test/` (the six test files and the files they become), `apps/trading/src/seed/`, `scripts/`, `catalog/catalog.json` (its `test` values, and its `e2e` values, by script), `tests/e2e/` (one end-to-end file the line, split by script: see change log 2026-11-29), `docs/vulnerabilities/*.md` and `.zazz/project/scenario-catalog.md` (the paths of the test files which moved, by script: D-9), `.zazz/specifications/003e-code-file-size.md`, `.zazz/specifications/README.md`, `.zazz/architecture/repository-layout.md`, `AGENTS.md` (one row of its commands table), `package.json` (one script), `.githooks/pre-push` (one line), `.github/workflows/ci.yml` (one step) — or, never committed, a script or a record under `.zazz/ephemeral/` of the worktree. Anything else stops the work. **This widens a sub-agent's own directories for this deliverable alone**, as the cleanup's specification did for its own.

### In scope

| Path | New / modified / removed | Reason |
| --- | --- | --- |
| `apps/trading/test/safe.int-spec.ts`, `apps/accounts/test/functional.int-spec.ts`, `apps/gateway/test/safe.int-spec.ts`, `apps/notifications/test/functional.int-spec.ts`, `apps/accounts/test/scenarios/auth.int-spec.ts`, `apps/accounts/test/scenarios/fs-xss-ssrf.int-spec.ts` | removed, and their files | Six test files over the line (D-1, D-2) |
| `apps/trading/src/seed/seed.service.ts`, `apps/trading/src/seed/orders.ts`, `apps/trading/src/seed/trades.ts` | modified, new | The data builders leave the service (D-5) |
| `scripts/start.mjs`, `scripts/launcher/{services,footprint,health,lab}.mjs` | modified, new | The launcher behind its entry (D-3) |
| `scripts/check-scenarios.mjs`, `scripts/scenario-check/{schema,catalogue,requests,ground-truth}.mjs` | modified, new | The checker behind its entry (D-4) |
| `scripts/check-scenarios.spec.ts`, `scripts/check-scenarios.command.spec.ts`, `scripts/check-audit.spec.ts`, `scripts/check-audit.command.spec.ts`, `scripts/relay.spec.ts`, `scripts/relay.failures.spec.ts` | modified, new | The three specifications by the function under test (D-6) |
| `scripts/check-sizes.mjs`, `scripts/check-sizes.spec.ts` | new | The checker and its test (D-8) |
| `catalog/catalog.json` | modified, by script | The `test` of the 19 entries which name a file that moves (AC5) |
| `docs/vulnerabilities/*.md`, `.zazz/project/scenario-catalog.md` | modified, by script | Every path which names a test file that moved (D-9, AC13) |
| `package.json`, `.githooks/pre-push`, `.github/workflows/ci.yml`, `AGENTS.md` | modified | `pnpm size:check`: its script, its line in the hook, its step in CI, its row in the commands table (D-8) |
| `.zazz/architecture/repository-layout.md` | modified | The tree as it is |
| `.zazz/specifications/README.md`, `.zazz/specifications/003e-code-file-size.md` | modified, new | This specification's row; this file |

### Out of scope

- Every file of a service's source but the seed's; `libs/`; `postman/`; `tests/`; the three snapshots; `pnpm-lock.yaml`.
- The eight code files between 300 and 400 lines (`tests/e2e/scenarios-graphql.e2e-spec.ts` 390 and the rest): under the line, they stay.
- `scripts/check-audit.mjs` (315 lines) and `scripts/relay.mjs` (192): under the line, only their specifications split.
- Every document: #12's, and the tables of contents it makes. This specification gets its own through the script of #12 when it is merged.
- The setup page's list of commands: the release step writes it from a clean clone.

---

## 4. Decisions

### D-1 — A test file over the line becomes files which each start the service themselves

**Decision.** Each new file carries the suite's setup block — its hooks, its tokens, its helpers — as every test file of a service already does. It can be run alone: `pnpm --filter @vcx/<service> exec vitest run --config vitest.config.int.ts <file>`.

**Why.** Over parts registered into one file by functions — one service start for the whole suite, as today: that pattern is not a test file a reader knows, it cannot be run alone, and `docs/` and every brief say a scenario's test is a file. The cost is measured per file and read again after: a service start is about 7 seconds in trading (its MySQL engine: 56 seconds over 8 files on the base), 2.3 in accounts, 0.9 in notifications and 0.5 in the gateway; the splits of D-2 add about fourteen starts, and the duration of each suite before and after stands in the run log (AC2). As few files as the line allows keeps the cost there (D-2).

### D-2 — A file of a split sits in a folder named for the suite, and is named for the operations it holds

**Decision.** The suite's file becomes a folder of its name under `test/` — `apps/trading/test/safe/`, `apps/accounts/test/functional/`, `apps/gateway/test/safe/`, `apps/notifications/test/functional/` — and a file in it is `<operations>.int-spec.ts`. A scenario file splits by family, beside its siblings in `test/scenarios/`. **Every test moves whole, its full name unchanged:** where the cut falls inside a `describe`, the wrapper's title is repeated in each file, so that the name Vitest prints — every ancestor title, then the test's — is the same as before. The grouping proposed below is guidance; the rule is the line: each file under 400 lines with its setup, as few files as that allows, and nothing split that is under the line unless it sits inside a block which is.

| Suite, on the base | What it holds | A grouping |
| --- | --- | --- |
| `apps/trading/test/safe.int-spec.ts` — 960 lines, 42 tests, setup 83 | The fake data (85 lines); the safe operations (476: `markets(q)` 129, `User.orders`, `deposit`, `withdraw`, `tickPrices`, `settleOrder`, `placeOrder`, `buyAtMarket`, `cancelOrder`, `updateOrder`, the REST routes); money conserved (80); authorization (168); concurrency (68) | `safe/baseline.int-spec.ts` (the fake data, money conserved, concurrency); `safe/markets-and-prices.int-spec.ts`; `safe/wallets-and-orders.int-spec.ts`; `safe/rest-and-authorization.int-spec.ts` |
| `apps/accounts/test/functional.int-spec.ts` — 773, 30 tests, setup 26 | The safe operations, one test per operation (640); authorization (50); own data (57) | `functional/` in three or four files by the module of the operations, each repeating the wrapper's title; `functional/authorization-and-own-data.int-spec.ts` |
| `apps/gateway/test/safe.int-spec.ts` — 730, 33 tests, setup 47 | The thirteen safe endpoints of the edge (353); the REST pass-through (283); the tickers when trading is gone (48) | `safe/edge.int-spec.ts` in two files by the endpoints' area; `safe/passthrough.int-spec.ts`; `safe/tickers.int-spec.ts` |
| `apps/notifications/test/functional.int-spec.ts` — 710, 22 tests, setup 55 | A crossed alert produces one signed delivery (99); the settings (91); the alerts (155); the webhooks (119); the alert imports (98); the announcements (94) | `functional/alerts-and-deliveries.int-spec.ts`; `functional/settings-and-webhooks.int-spec.ts`; `functional/imports-and-announcements.int-spec.ts` |
| `apps/accounts/test/scenarios/auth.int-spec.ts` — 617, 37 tests, setup 41 | AUTH-001 to AUTH-005 (198 lines); CRYPTO-001 to 003, COOKIE-001, COOKIE-002, DESER-001 (284); INFO-001, GQL-005 (94) | `scenarios/auth.int-spec.ts` (AUTH-001 to 005, INFO-001, GQL-005 — 333 lines); `scenarios/legacy-client.int-spec.ts` (CRYPTO-001 to 003, COOKIE-001, COOKIE-002, DESER-001 — 325) |
| `apps/accounts/test/scenarios/fs-xss-ssrf.int-spec.ts` — 418, 17 tests, setup 19 | FS-001 to 003 (178); XSS-002, XSS-004 (121); SSRF-002 (101) | `scenarios/fs.int-spec.ts`; `scenarios/xss.int-spec.ts`; `scenarios/ssrf.int-spec.ts` |

**Why.** Over a cut at a line count: a file named by a number holds nothing a name says. Over one file per operation: fifteen more service starts in trading alone, for files of 150 lines each — the rule is the line, not the smallest file.

### D-3 — The launcher keeps its entry, and its parts are four modules

**Decision.** `scripts/start.mjs` stays what `pnpm start` runs and what `scripts/start.spec.ts` and `tests/e2e/lab.ts` import; it exports every name it exports today and holds `main`. Its parts, under `scripts/launcher/`: `services.mjs` (`START_ORDER`, `ENGINES`, the ports and the relay ports, the secrets of a run, what needs building first, the two timeouts), `footprint.mjs` (the temporary directories, the engine processes, what a run can leave behind), `health.mjs` (`isHealthy`, `http2StatusIs`, `waitForHealth`) and `lab.mjs` (`startLab`). The entry re-exports what its parts hold.

**Why.** Over a new folder with a new entry: three importers and the command would change to gain nothing. Over splitting by line count: the four subjects are the four things the launcher does, and each is tested by one group of its specification's cases. The entry is the index: it names its parts by its imports.

### D-4 — The scenario checker keeps its entry, and its parts are four modules

**Decision.** `scripts/check-scenarios.mjs` keeps every exported name and the command's tail. Under `scripts/scenario-check/`: `schema.mjs` (`validateAgainst`, `isOfType`, `describe`), `catalogue.mjs` (`counterpartsOf`, `filesOf`, `designedIds`, `problemsIn`, `registeredFiles`), `requests.mjs` (`requestsIn`, `requestedIds`), `ground-truth.mjs` (`hashesOf`, `SCOPE_NOTE`, `scannerFindingsIn`). The entry re-exports them.

**Why.** Over one file per check at the top of `scripts/`: nine scripts of the same kind in one folder, where a reader looks for the command. The entry is the index.

### D-5 — The seed's data leaves its service by entity

**Decision.** `openOrders()` and what only it uses move to `apps/trading/src/seed/orders.ts`; `seedTrades()` and what only it uses to `apps/trading/src/seed/trades.ts`; `seed.service.ts` keeps the service and imports both.

**Why.** Over splitting the class: the class is 120 lines; the two functions which build the fake records are 283. Their output must be what it was, and a pure function which moves unchanged is the easiest thing to prove so.

### D-6 — A specification of a script splits by the function under test

**Decision.** `scripts/check-scenarios.spec.ts` (562 lines): `the command` (196 lines) and `a request per scenario` (64) move to `check-scenarios.command.spec.ts`, with the fixtures they need. `scripts/check-audit.spec.ts` (495): `the command` (248) moves to `check-audit.command.spec.ts`. `scripts/relay.spec.ts` (408): the three last blocks — the service which does not answer, the caller, the port which cannot be listened on (97 lines) — move to `relay.failures.spec.ts`, with the stand-ins they need. No test changes its name or its assertions; a fixture is carried whole or shared through a module of the folder, never rewritten.

**Why.** Over a cut inside a block: a block is a function's cases; a file which holds some of them and not others teaches less than one which holds a function's. The first blocks stay in the files of today, so that the names a reader knows still open something.

### D-7 — Nothing split that is under the line, and no helper invented for the split alone

**Decision.** The eight files between 300 and 400 lines stay. The setup block is carried into each new test file, not factored into a new helper module which only the new files use.

**Why.** Over splitting all twenty: the rule is the line. Over a shared setup module: the existing files of a service each carry their own, a file which carries its own proves the clean stop by itself, and a helper which half a suite uses is two conventions where there was one. If a later deliverable wants one setup module for all of a service's files, that is its decision, made for all of them.

### D-8 — A check of the repository fails on a file over the line, from now on

**Decision.** `scripts/check-sizes.mjs`, run by `pnpm size:check`: over the files `git ls-files` names, it counts the lines of every document (`.md` outside `.agents/`) and of every code file (`.ts`, `.mts`, `.js`, `.mjs`, `.cjs`), and exits 1 naming each of 400 lines or more; it prints the longest of each kind and their counts when it passes. It is in the pre-push hook after the format check and in CI as its own step; the commands table of `AGENTS.md` gains its row. `scripts/check-sizes.spec.ts` tests the function which decides, on fixtures in memory: 399 lines pass, 400 fail, a vendored path and a file of data are not counted.

**Why.** #12's D-9 left the checker to this deliverable, for documents and code together: one rule, one checker. Over a count by hand at each review: the Project Owner watched reviews accept long files for a day. The limit is a number because a check needs one — 400, the line the Project Owner named.

### D-9 — Every path which names a file that moved follows, where it is not a record

**Decision.** A scenario's documentation names its test file (`- **Tests:** apps/accounts/test/scenarios/fs-xss-ssrf.int-spec.ts`), and the scenario catalogue document has a column of test files. Each path under `docs/` and under `.zazz/`, outside the specifications written before this one, which names a file this deliverable moves is rewritten to the file which holds the scenario's tests now, by script. The specifications written before are records and keep their paths.

**Why.** The first documentation round's path check holds every path in back ticks under `docs/` to an existing file; a path which names a file that is gone is a page left untrue. Over leaving them: the deliverable on documents met the same gap from the other side — its specification listed the catalogue and not the schema which holds it — and a path is held by nothing but a reader.

---

## 5. Agent implementation rules

Commit and push to `phase-3e-code-file-size` only; never merge, never touch another branch or worktree. Every command runs in `/Users/michael/Dev/zazzcode/vuln-nestjs-wt/codefilesize`; scripts and records live under its `.zazz/ephemeral/`.

**What is yours, by section 3:** the six test files and their folders, the seed's folder, `scripts/`, the catalogue's `test` values by script, this specification and its row, the layout page, and — for the checker — the four shared files section 3 names, each by one line. Anything else shared: stop and end the turn with what you need and why.

**The lab's ports.** A service's `test:int` takes that service's port. You run one service's at a time, each after that service's files are split; `pnpm test:e2e` and `pnpm test:api` take every port: you run them once, at the end, when the Lead Agent says the machine is yours — and if the word has not come, you list them as not run.

**Before every push:** `pnpm lint` with its summary line read, `pnpm format:check`, `pnpm test`, each exit code read; after the catalogue changed, `pnpm scenario:check`.

**One slice, one commit, one push**: one service's test files, the launcher, the checker, one specification, the seed, the checker of sizes. Fifteen minutes at most between pushes; before the turn ends for any reason, commit and push everything and append "Where I stopped".

**The names before and after (AC2) are collected by a script of yours** which runs a suite with Vitest's JSON reporter and writes every test's full name, one per line, sorted — before the split, on the base, in the same worktree; and after.

**Run log:** `.zazz/ephemeral/003e-code-file-size-run-log.md`, append-only, the time from `date` in the same command that appends: `echo "$(date '+%Y-%m-%d %H:%M') — …" >> .zazz/ephemeral/003e-code-file-size-run-log.md`. The first line before the reading begins, within five minutes.

**Halt conditions:** a change is needed outside section 3; a test's full name or its body would change to make a split easy; a service's `test:int` does not exit 0 after its split; a snapshot or the lockfile shows in `git status`; the same check fails three times in a row.

---

## 6. Acceptance criteria

- **AC1 — No code file and no document over the line.** `pnpm size:check` exits 0 on the tip and names the longest document and the longest code file. Verified by that command.
- **AC2 — The same tests, by name.** For each of the four services' `test:int` and for `pnpm test`: the sorted list of every test's full name before the split, on the base, and after it are identical — compared by `diff`, which prints nothing; the counts are the base's (gateway 78, accounts 146, trading 120, notifications 86; the unit suites as the base prints them). Verified by the five pairs of lists under `.zazz/ephemeral/` and the five `diff` exit codes in the run log — and, beside each service's list, the suite's duration as Vitest printed it, before and after.
- **AC3 — Every file runs alone.** Each new test file, run alone by the command of D-1, exits 0. Verified by each exit code in the run log.
- **AC4 — Each split file is seen to fail for the right reason.** For each new file of a test suite — one regression check: in a scenario file, the flaw removed and the exploit test failing by its name; in a file of safe operations, the guard or the check removed and the counterpart's test failing by its name; in a specification of a script, one line of the function under test broken and its test failing by its name; then restored, and the file green again. One line per file in the run log: what was removed, the file run, how many tests failed, the name among them, the restore. Verified by reading the run log, and by the Lead Agent repeating two of them.
- **AC5 — The catalogue and the ground truth.** The `test` of the 13 entries which named `apps/accounts/test/scenarios/auth.int-spec.ts` and of the 6 which named `fs-xss-ssrf.int-spec.ts` names the file which holds the scenario's tests now; no other value of the catalogue changes; `pnpm scenario:check` exits 0; `tests/expected-hashes.json`, `tests/expected-scanner-findings.json`, `tests/expected-audit.json` and `pnpm-lock.yaml` are byte-identical to the base. Verified by a script which, for each of the 19 entries, finds the entry's ID in the test titles of the file it names, and by `git diff <base>..HEAD --stat -- tests pnpm-lock.yaml` printing nothing.
- **AC6 — The launcher.** `Object.keys` of `scripts/start.mjs` imported, sorted, is the same before and after; `scripts/start.spec.ts` exits 0; the lab starts and stops: `pnpm test:e2e` exits 0. Verified by a script's two lists and `diff`, and by the exit codes.
- **AC7 — The scenario checker.** The exported names of `scripts/check-scenarios.mjs` are the same before and after; `pnpm scenario:check` and its specification files exit 0. Verified as AC6.
- **AC8 — The seed is what it was.** `apps/trading/src/seed/orders.ts` and `trades.ts` export the two functions with their bodies unchanged (`git diff <base>..HEAD -- apps/trading/src/seed/` shows them moved, by Git's rename detection or by a comparison of the lines); `pnpm test:e2e` and `pnpm test:api` exit 0 — they pin the fake data. Verified by that diff and those exit codes.
- **AC9 — The checker of sizes.** `scripts/check-sizes.mjs` exits 0 on the tip; with a file of 400 lines planted under `scripts/` (and removed in the same command) it exits 1 naming the file; `scripts/check-sizes.spec.ts` is red with the limit's comparison reversed and green restored. Its row is in the commands table of `AGENTS.md`; its line in `.githooks/pre-push`; its step in `.github/workflows/ci.yml`. Verified by those runs in the run log, by reading, and by one push through the hook.
- **AC10 — Scope.** `git diff origin/main...HEAD --name-only` lists only the paths of section 3. Verified by that command.
- **AC11 — Clean.** `pnpm lint` (0 warnings), `pnpm format:check`, `pnpm test`, the four `test:int`, `pnpm test:e2e`, `pnpm test:api`, `pnpm scenario:check`, `pnpm audit:check`, `pnpm size:check`: each exit 0 on the tip. Verified by each exit code.
- **AC12 — The layout page.** `.zazz/architecture/repository-layout.md` names the folders and files this deliverable adds and no file it removed; every path it names exists. Verified by the Lead Agent's script over its trees, and by reading.
- **AC13 — No path names a file that is gone.** A script extracts every path in back ticks under `docs/` and under `.zazz/`, outside the specifications written before this one, which begins with `apps/`, `libs/`, `scripts/`, `tests/` or `catalog/`, and checks that each exists: none is missing, on the tip. The model is the first documentation round's `003a-check-paths.mjs`, under `.zazz/ephemeral/wt-archive/docs/` of the root checkout. Verified by that script's output in the run log.

---

## 7. Test strategy

One new test of the repository: `scripts/check-sizes.spec.ts` (AC9), on the function which decides, with fixtures in memory — it would fail if the limit were compared with `>` for a file of exactly 400 lines, or if a vendored path were counted. No other test is added: the suites are the deliverable's own proof, by name (AC2) and by the regression check of each file (AC4). A test which asserted that a file has fewer than 400 lines by its path would be the checker written a second time.

---

## 8. Execution sequence

1. This specification, committed first; the draft pull request opened by the Lead Agent.
2. The names before: the five lists on the base, in the worktree (AC2). One command each; the lists kept.
3. **The checker first** (D-8): `scripts/check-sizes.mjs`, its test red then green, its script, its hook line, its CI step, its row in `AGENTS.md`; `pnpm size:check` names the twelve. One commit: from here every push proves no file grew past the line.
4. The launcher (D-3): the four modules, the entry; the exported names compared; `scripts/start.spec.ts`. Its existing cases are the proof. One commit, one push.
5. The scenario checker (D-4): as the launcher. One commit.
6. The three specifications of scripts (D-6): one commit each, each with its regression check.
7. The seed (D-5): one commit.
8. One service at a time — trading, accounts, gateway, notifications (D-1, D-2): the folders and files; each file alone (AC3); one regression check per file (AC4); the service's `test:int`; the names after, compared with before. One commit per service, one push. The catalogue's 19 values follow in the commit of accounts, and with them the paths of D-9.
9. When the Lead Agent says the machine is the agent's: `pnpm test:e2e`, `pnpm test:api`, `pnpm scenario:check`, `pnpm audit:check`.
10. The layout page; the report; "Where I stopped".
11. The Lead Agent: the gate; two reviewers; CI green on the tip; the body.

The checker's shape:

```js
// Fails on a tracked file of LIMIT lines or more: a document (.md outside .agents/) or a code file.
export const LIMIT = 400;
export const isCounted = (file) =>
  (!file.startsWith('.agents/') && file.endsWith('.md')) ||
  /\.(?:ts|mts|js|mjs|cjs)$/.test(file);
export const linesOf = (text) => text.split('\n').length - (text.endsWith('\n') ? 1 : 0);
export function oversized(files, limit = LIMIT) {
  return Object.entries(files)
    .filter(([file]) => isCounted(file))
    .map(([file, text]) => ({ file, lines: linesOf(text) }))
    .filter(({ lines }) => lines >= limit);
}
```

---

## 9. Definition of done

- [ ] AC1 to AC13 verified, each with what verifies it.
- [ ] The five pairs of names identical; each new file seen red on its regression check and green restored.
- [ ] `git diff origin/main...HEAD --name-only` lists only the paths of section 3.
- [ ] The report written; the run log current.
- [ ] CI green on the tip.

---

## 10. Open questions

- **OQ-1 — The cost in service starts.** The splits of D-2 add about fourteen; the duration of each suite before and after is in the run log (AC2). Treated as resolved for this build by the Lead Agent, for the reasons of D-1; the Project Owner sees the measured figure in the pull request and may ask for fewer files.

---

## 11. Run log protocol

`.zazz/ephemeral/003e-code-file-size-run-log.md` in the worktree: append-only, the time from `date` in the same command that appends; a line per command with its exit code, per regression check with what it removed and the test's name, per commit with its hash and push.

---

## 12. Agent implementation prompt

```text
You are the Contributor Agent of .zazz/specifications/003e-code-file-size.md of vuln-nestjs, a deliberately vulnerable NestJS lab. The flaws are the product: you never fix one.
Worktree: /Users/michael/Dev/zazzcode/vuln-nestjs-wt/codefilesize — every command and file path is inside it.
Branch: phase-3e-code-file-size. Commit and push there only. Never merge, never touch another branch or worktree.
Read AGENTS.md, then the specification whole. What is yours is section 3's, and nothing else: for a shared file it does not name, end your turn with what you need and why.
A test moves whole, its full name unchanged; no assertion changes. The catalogue's test values change by script; no snapshot and no lockfile by hand.
One slice, one commit, one push. Before every push: pnpm lint (read its summary line), pnpm format:check, pnpm test; each exit code read.
You run one service's test:int at a time, after that service's files are split. pnpm test:e2e and pnpm test:api wait for the lead's word.
Your run log is .zazz/ephemeral/003e-code-file-size-run-log.md: append-only, its first line within five minutes, a line at every event, its time from date in the same command. A regression check is done when its line is in the run log.
Before you stop, for any reason: commit and push everything, and append "Where I stopped".
Halt on the conditions of section 5, and say so in the run log.
```

The Verifier Agents: after the gate, two `service-reviewer`s, one per axis of `pr-review`, each sent a brief written from the skill — the changed files, the gate's exit codes, the five pairs of names, the regression checks, the specification, and what is not a finding. Their findings files are `003e-review-spec.md` and `003e-review-standards.md` under `.zazz/ephemeral/` of the worktree; the Lead Agent closes what is worth closing before the body is published.

---

## 13. Implementation and review changes

**2026-11-29 — a thirteenth file over the line, from `tests/e2e/`, added to scope.** This specification was drafted on 2026-11-28 and named twelve files over the line. PR #16 (the end-to-end scenarios) was merged to `main` afterwards and `tests/e2e/scenarios-accounts-sessions.e2e-spec.ts` came in at 445 lines — over the line. AC1 (`pnpm size:check` exits 0, no code file 400 lines or more) cannot pass while it stands, so the file is split, by family, the way its service-level counterparts were (D-2): `scenarios-accounts-auth.e2e-spec.ts` (AUTH-001 to 005, INFO-001, GQL-005) and `scenarios-accounts-legacy.e2e-spec.ts` (CRYPTO-001 to 003, COOKIE-001, COOKIE-002, DESER-001). Every test moves whole, its full name unchanged. The `e2e` value of the 13 entries which named the old file (added to the catalogue by PR #17) is rewritten by script to the file which holds the scenario's end-to-end test now; `pnpm scenario:check` passes; the three snapshots and the lockfile are untouched. `tests/e2e/` is added to the strict scope of section 3 for this one file and its `e2e` catalogue values.

**2026-11-29 — three fixes deferred from PR #12 (the documents round), carried here.** The documents deliverable's review left three small corrections that touch files this deliverable already owns or is permitted (`catalog/`, `docs/`, `.zazz/specifications/`): (a) the `documentation` property of `catalog/catalog.schema.json` is given a `description`, as every other property has; (b) the four mislabelled links of the Families table in `docs/vulnerabilities/index.md` (the ACCESS, SQL, LOGIC and GQL rows pointed their link text at a single page such as `access.md` where the row is a folder) are pointed at the folders they name; (c) `.zazz/specifications/003d-documents-size.md` line 139 corrects a stale count (`122` to `106`). None touches a vulnerable operation, a test or a snapshot.

---

*End of specification.*
