# Verification and release — Deliverable Specification

**Worktree / branch:** `vuln-nestjs-wt/release` / `phase-5-release-verify` (the first branch, `phase-5-release`, was merged in pull request 14 with this specification and the coverage check alone, and deleted)
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** M5 — Released
**Deliverable:** Step 5: a full verification from a clean clone, the finished documentation, and the tag
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-28 (drafted ahead of its base; committed as the first commit of the branch once `main` holds the steps before it)
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** one pull request, because its evidence is of one tree: the verification, the documentation it refreshes and the plan's statuses must describe the same commit. Nothing in it can be reviewed apart from the clone it was run on
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges, and the tag follows the merge (D-6)
**Run log:** `.zazz/ephemeral/005-release-run-log.md` in the root checkout (ignored by Git) · **Execution tracking:** none. The pull request is the record
**Implementation coordination:** the Lead Agent, alone; two Verifier Agents (`service-reviewer`), one per axis of `pr-review`, read the result · **Companion skills:** `pr-review`, `pr-builder`, `doc-check`
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** The plan's section 6 defines this step and the Project Owner approved the plan on 2026-11-26. The instruction of 2026-11-28 to take the handoff up names Step 5 last, after the three deliverables of that day.

**The base.** `main` once #11 (the package scope), #12 (the documents) and the deliverable on code files are merged — and, before them, #6 to #10. The verification is of that `main` with this branch's commits on it; the clone is made from the branch's tip, which differs from `main` by documentation, by one script with its test and by the three files of D-3.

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
  - [D-1 — The clone is a clone, and its caches start cold](#d-1--the-clone-is-a-clone-and-its-caches-start-cold)
  - [D-2 — Every success criterion has one command, and its output goes in the pull request as printed](#d-2--every-success-criterion-has-one-command-and-its-output-goes-in-the-pull-request-as-printed)
  - [D-3 — Two criteria become a command](#d-3--two-criteria-become-a-command)
  - [D-4 — The documentation is rewritten from the clone](#d-4--the-documentation-is-rewritten-from-the-clone)
  - [D-5 — Step 4 is recorded as delivered where it is](#d-5--step-4-is-recorded-as-delivered-where-it-is)
  - [D-6 — The tag follows the merge, by the Project Owner's hand](#d-6--the-tag-follows-the-merge-by-the-project-owners-hand)
  - [D-7 — SC8's evidence is two records, and the second was made on purpose](#d-7--sc8s-evidence-is-two-records-and-the-second-was-made-on-purpose)
  - [D-8 — The tools of the verification which are not files of the repository are brought to the clone](#d-8--the-tools-of-the-verification-which-are-not-files-of-the-repository-are-brought-to-the-clone)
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

A fresh clone of the branch — a new `git clone`, no worktree, no `node_modules`, no `dist/`, no Git setting — is installed, built, started, exercised and stopped, and every success criterion of [the project plan](../project/project-plan.md#4-success-criteria) is checked against it, each with the command that checks it and what the clone printed. The clone carries the packages as `@vcx/*`, the documents as #12 split them and the code files as the deliverable after it: the verification is of the tree a reader meets. `docs/setup-and-testing.md` and the READMEs say what that clone printed. The implementation plan and the index of specifications say which step is where. The evidence is in the pull request. After the merge, the tag `v1.0.0`.

---

## 1. Required reading

- [AGENTS.md](../../AGENTS.md): the invariants and the commands.
- [project-plan.md](../project/project-plan.md): section 4 (the success criteria), section 7 (the build order and the milestones), section 10 (the open questions).
- [implementation-plan.md](../project/implementation-plan.md): section 6 (this step), section 7 (the conventions).
- [setup-and-testing.md](../../docs/setup-and-testing.md): every command, to be run again.
- [testing-strategy.md](../architecture/testing-strategy.md): section 7 (the definition of done).
- [dependencies.md](../../docs/vulnerabilities/dependencies.md): the eight pins, for SC7 and for A06.
- The lead's notes of 2026-11-28 in the root checkout (`.zazz/ephemeral/s11-release-notes.md`, `s12-release-notes.md`): what the first draft did not hold.

---

## 2. Invariants

- **INVARIANT 2 — Never upgrade or remove a vulnerable dependency pin.** The verification runs `pnpm audit:check` and `pnpm audit:lab`; it changes no manifest but one line of the root's `scripts`.
- **INVARIANT 5 — Safety rails stay.** The clone is exercised on `127.0.0.1` only, with fake data, and stopped; nothing it downloads is kept beyond the two database binaries' caches.
- **INVARIANT 7 — Generated ground truth is never hand-edited.** The clone's checks are run; nothing is re-snapshotted unless a check fails, which is a halt.
- **INVARIANT 9 — Never document a command that has not been run.** Every command and every count the documentation gains here is what the clone printed.

---

## 3. Scope

### Approved review shape

One pull request: the verification's evidence, the documentation it refreshes, the plan's statuses.

### Strict scope constraint

Every file this deliverable changes is under `docs/` or is the README at the root, `.zazz/project/implementation-plan.md`, `.zazz/project/project-plan.md`, `.zazz/project/scenario-catalog.md` (its ratio section alone), `.zazz/specifications/README.md`, `.zazz/specifications/005-release.md`, `scripts/check-coverage.mjs` with its unit test, the root `package.json` under `scripts` alone (one line), `.github/workflows/ci.yml` (one step of the `ground-truth` job), or `AGENTS.md` (one row of its commands table, and the sentence above it, which dates the rows). No other manifest line, no lockfile, no snapshot, no file under `apps/` or `libs/`.

### In scope

| Path | New / modified | Reason |
| --- | --- | --- |
| `.zazz/specifications/005-release.md` | new | This file |
| `docs/setup-and-testing.md` | modified | Its status, its counts, its outputs and its list of variables, as the clone printed them |
| `README.md`, `docs/README.md`, `docs/architecture.md` | modified | What was written for the scaffolding and is no longer true: the scenario counts, the documentation's shape, the commands, the row of a page which does not exist |
| `.zazz/project/implementation-plan.md`, `.zazz/project/project-plan.md` | modified | Which step is where; Step 4 delivered without a branch of its own; the counts of SC5 |
| `.zazz/specifications/README.md` | modified | The status of every row, as `git log --merges` gives it |
| `scripts/check-coverage.mjs`, `scripts/check-coverage.spec.ts` | new | SC4 and SC7 as a command (D-3) |
| `package.json`, `.github/workflows/ci.yml`, `AGENTS.md` | modified | `pnpm coverage:check`, its step where the catalogue and the audit are checked, and its row in the commands table (D-3) |

### Out of scope

Any other change to code, a manifest, a dependency, a snapshot or a scenario. A defect the verification finds is a finding for its own pull request, and it stops this one (section 5).

---

## 4. Decisions

### D-1 — The clone is a clone, and its caches start cold

**Decision.** `git clone` of the branch's tip into a directory outside the repository and every worktree. Before the first start, the two caches of the database binaries — `~/.cache/mongodb-binaries` and `<tmpdir>/mysqlmsn/binaries` — are moved aside, and moved back once the clone's start has downloaded its own; if the download fails, the moved caches are put back and the failure is the evidence. No other worktree's tests run while they are aside.

**Why.** SC1 says "needing nothing but the two one-time database binary downloads": a clone that finds the binaries cached proves nothing about the download. Over a warm cache: it would verify the convenience, not the criterion. The cost is one download of about 870 MB, once.

### D-2 — Every success criterion has one command, and its output goes in the pull request as printed

**Decision.** Section 6 gives each criterion its command and what passes. The outputs are kept under `.zazz/ephemeral/005-release/` of the root checkout and quoted in the pull request's body, elided only where marked.

**Why.** Over a prose summary: a criterion met is a command that exited 0, and a reader can tell which.

### D-3 — Two criteria become a command

**Decision.** SC4 (every OWASP Top 10 and API Security Top 10 category has a scenario) and SC7 (libraries at a vulnerable version in one workspace and a patched one in another) are checked by `scripts/check-coverage.mjs`, with a unit test; the command runs in CI's `ground-truth` job, and the commands table of `AGENTS.md` names it. **A06 is covered by the eight pins alone**, which are not entries of the catalogue: the script holds their category in a list of its own, naming `docs/vulnerabilities/dependencies.md`. **SC7's list is what the tree holds, not one written beforehand:** the script walks the versions `pnpm -r list --depth Infinity --json` resolves, follows a workspace library's link, names every library which a workspace holds at a version the audit snapshot carries an advisory for and another workspace holds at another version, and fails under four.

**Why.** Both are set comparisons over data the repository already holds — the catalogue's `owasp` fields and the versions the lockfile resolves per workspace. A reading is not re-done when a scenario is added; a command is. Over a table in the documentation: `index.md` keeps its table, and the command keeps it true. The first draft named six libraries and one of them, `dot-prop`, has no patched copy in another workspace: a check written from a list would pass on a list and fail on the tree.

### D-4 — The documentation is rewritten from the clone

**Decision.** `docs/setup-and-testing.md` keeps its shape; its status line, its counts (unit, integration, end-to-end, Newman's requests), its `pnpm scenario:check` and `pnpm audit:lab` outputs, its table of variables (which gains every variable the four services read) and its by-hand section say what the clone printed and did; its list of commands gains `pnpm size:check` and `pnpm coverage:check`, run in the clone.

**Why.** Invariant 9. The page was written for the scaffolding and says so; every number in it is the scaffolding's.

### D-5 — Step 4 is recorded as delivered where it is

**Decision.** The implementation plan's section 5 gains a dated note: the eight pins were installed with the services that reach them (Step 2), the audit snapshot was regenerated with each, and the reachability statements are in `dependencies.md` (the documentation pass); no `phase-4-dependencies` branch was cut. The index of specifications says the same in its row.

**Why.** The plan's Step 4 names three things, and all three are on `main`; a branch that changed nothing could only re-state them. The Project Owner sees the note in the pull request and may ask for the branch.

### D-6 — The tag follows the merge, by the Project Owner's hand

**Decision.** This branch is not tagged. The pull request names the commit `main` will hold and the command — `git tag -a v1.0.0 <merge commit> -m "VCX 1.0.0" && git push origin v1.0.0` — for the Project Owner to run after merging, or to ask the Lead Agent to run on their word.

**Why.** A tag is the one thing in the repository that cannot be changed without everyone seeing; it should be of the merged `main`, which does not exist when this branch is verified.

### D-7 — SC8's evidence is two records, and the second was made on purpose

**Decision.** AC8 counts 77 lines. Seventeen are the builders' — the gateway's thirteen and notifications' four — in the run logs the Lead Agent keeps under `.zazz/ephemeral/wt-archive/`. Sixty are the pass of 2026-11-28 (`.zazz/ephemeral/005-sc8-run-log.md` in the root checkout): accounts' 33, trading's 21 and notifications' other 6, each made with one helper which hardened the marked line, ran the file, restored the tree and proved it clean. The pull request's body gives the counts and names the two records.

**Why.** The builders of accounts and trading left their lines in worktrees which did not survive their merges; a criterion which rests on a record needs the record, not the memory of one. The pass costs an afternoon and finds what the criterion fears: a test which stays green without its flaw.

### D-8 — The tools of the verification which are not files of the repository are brought to the clone

**Decision.** #12's five proofs (kept whole, fenced lines, anchors, links, lengths) and the Lead Agent's check of the layout page live under `.zazz/ephemeral/`, which a clone does not hold: they are copied from the Lead Agent's checkout and run against the clone's root. None is added to the repository here.

**Why.** Over adding them as scripts of the repository: a link checker and a size checker of the repository are a decision of their own — the size checker came with the deliverable on code files; a checker of links has not been asked for. Over running them in the Lead Agent's worktree: the criterion is of the clone.

---

## 5. Agent implementation rules

Commit and push to `phase-5-release` only. Every command runs in the fresh clone, from its root, unless this specification says otherwise; the worktree is where the documentation is written. Nothing else runs on the lab's ports while the clone's suites run. A commit message goes in a file: `git commit -F`. The run log is `.zazz/ephemeral/005-release-run-log.md` in the root checkout, append-only, its times from `date` in the same command that appends; every command of the verification is a line with its exit code.

**Halt conditions:** any of the clone's commands exits nonzero; a lab does not stop cleanly; a criterion cannot be met by documentation; a change is needed outside section 3.

---

## 6. Acceptance criteria

Each names the success criterion it verifies, the command, and what passes.

- **AC1 (SC1) — A fresh clone installs and starts with one command, and stops leaving nothing behind.** In the clone: `pnpm install --frozen-lockfile` exits 0; `pnpm build` exits 0; `pnpm start`, with the two caches moved aside, prints "The lab is up", downloads the two binaries and names the addresses on `127.0.0.1`; `GET /api/v1/health` answers `ok` with three stores; one query joining the three services answers; `POST /api/v1/lab/reset` answers; an interrupt ends the command with exit 0 on macOS and prints no "did not stop cleanly"; afterwards `pgrep -lx mongod` and `pgrep -lx mysqld` print nothing and no listener remains on the lab's six ports. Verified by those commands' outputs, in the run log and the pull request.
- **AC2 (SC2) — Every scenario has an ID, a catalogue entry, documentation with a verified reproduction, an exploit test and, where meaningful, a counterpart asserted for the identical payload.** `pnpm scenario:check` exits 0 with 77 of 85 registered; #12's five proofs and the Lead Agent's check exit 0 against the clone (D-8); every service's integration suite and the end-to-end suite exit 0. Verified by those commands.
- **AC3 (SC3) — Ground truth is generated from one source, and drift fails CI.** `pnpm scenario:check` and `pnpm audit:check` exit 0 in the clone; their jobs are in `.github/workflows/ci.yml`. Verified by those commands and by reading the workflow.
- **AC4 (SC4) — Every OWASP Top 10 (2021) category and every OWASP API Security Top 10 (2023) category has a scenario.** `pnpm coverage:check` exits 0: the `owasp.top10` of the catalogue's entries with the eight pins' categories covers A01 to A10, its `owasp.api` covers API1 to API10, and it prints the scenario or the pin that covers each. Verified by that command.
- **AC5 (SC5) — The planned size, as built, is recorded.** 85 scenarios: 77 in application code and 8 pins. The number of vulnerable operations and of safe operations per service, as the four service contracts record them, is stated in one place — `index.md` — and the project plan's SC5 and the contracts agree with it. Verified by a script under `.zazz/ephemeral/` that counts the catalogue's distinct `source` files and reads the four contracts' counts, and by reading.
- **AC6 (SC6) — A scanner run can be scored without reading the repository.** `tests/expected-scanner-findings.json` holds one `expectedFinding: true` row per vulnerable source and one `false` row per protected counterpart: the counts, as `pnpm scenario:check` and the file give them, are in the pull request. Verified by reading the file's counts in the clone.
- **AC7 (SC7) — Four libraries at least, vulnerable in one workspace and patched in another.** `pnpm coverage:check` exits 0 and names each with the version every workspace resolves, as D-3 says: the list is the tree's. Verified by that command.
- **AC8 (SC8) — No scenario can be removed by a well-meaning refactor without a test failing.** 77 lines, by the two records of D-7: `grep -c` over the builders' run logs for the gateway's thirteen and notifications' four, and over `005-sc8-run-log.md` for the sixty, each line naming the scenario, the hardening, the failing test's name and the restore. Verified by those counts in the pull request's body, and by the Lead Agent repeating two scenarios of the pass with the helper.
- **AC9 (SC9) — Every service is built and tested on its own.** In the clone, `pnpm test:int` exits 0: four services, each started alone with its own store. Verified by that command.
- **AC10 (SC10) — No service calls another.** The lint rule is in the clone's `.oxlintrc.json` and `pnpm lint` exits 0; `grep -rl callService apps/*/src` names files under `apps/gateway` only. Verified by those commands.
- **AC11 — The documentation says what the clone printed.** Every command in `docs/setup-and-testing.md` was run in the clone, and each count and output in it is the clone's; its table of variables names every variable the four `environment.ts` files read; its status line no longer says "written for the scaffolding"; `README.md`, `docs/README.md` and `docs/architecture.md` say nothing that the clone contradicts, and `docs/README.md` names no page which does not exist. Verified by the run log's line per command and `doc-check`'s manual pass.
- **AC12 — The plan and the index are true.** Every row of `.zazz/specifications/README.md` names its pull request and its state, as `git log --merges` gives it; the implementation plan's steps say where each was delivered; SC5's counts are as AC5. Verified by reading, against `git log --merges`.
- **AC13 — The gate, from the clone.** `pnpm lint` (0 warnings), `pnpm format:check`, `pnpm size:check`, `pnpm test`, `pnpm build`, `pnpm test:int`, `pnpm test:e2e`, `pnpm test:api`, `pnpm scenario:check`, `pnpm audit:check`, `pnpm coverage:check`: each exit 0 in the clone at the tip. Verified by each exit code, read from where it was written.
- **AC14 — Scope.** `git diff origin/main...HEAD --name-only` lists only the paths of section 3. Verified by that command.
- **AC15 — The tree is the one the three deliverables left.** In the clone, `git grep '@zazzles/exchange-'` prints lines of the six specifications written before #11 and of the specifications' index alone; no document outside `.agents/` and no code file is 400 lines or more (`pnpm size:check`); the test files are where the deliverable on code files put them (`git ls-files 'apps/*/test/safe' 'apps/*/test/functional' 'scripts/launcher'`). Verified by those commands.

---

## 7. Test strategy

No automated test of the application: the clone runs the repository's own suites, and AC2, AC3, AC9 and AC13 are their exit codes. One script with a unit test (`scripts/check-coverage.spec.ts`: a category missing is named; a library at one version only is not named; fewer than four named fails; a workspace link is followed; the committed repository passes). The rest is commands with their outputs kept.

---

## 8. Execution sequence

1. The clone, the caches moved aside (D-1), the install, the build, the hook enabled: AC1's first half.
2. The suites, in the order of the definition of done: AC13, and with them AC2, AC3, AC9.
3. `scripts/check-coverage.mjs` and its test, its line in the root's `scripts`, its step in CI: AC4, AC7.
4. By hand, from the clone: start, health, the join, reset, stop, nothing left: AC1's second half; the caches moved back.
5. The tools of D-8 against the clone: AC2's proofs, AC15.
6. The documentation from what was printed: AC11. The plan and the index: AC12, AC5.
7. The evidence in the pull request: AC6, AC8, and every command's output. The gate; the two reviews; CI green on the tip. The body with `pr-builder`.

---

## 9. Definition of done

- [ ] AC1 to AC15 verified, each with its command's output.
- [ ] Every command of `docs/setup-and-testing.md` run in the clone.
- [ ] `git diff origin/main...HEAD --name-only` lists only the paths of section 3.
- [ ] The run log current, every command of the verification a line with its exit code.
- [ ] CI green on the tip.
- [ ] The body links this specification and lists each criterion with its evidence.

---

## 10. Open questions

- **OQ-1 — Who pushes the tag?** D-6 puts it after the merge, by the Project Owner's hand or on their word. To be answered in the pull request.
- **OQ-2 — A checker of links in the repository?** The proofs of #12 run here as tools (D-8). Whether one of them becomes a script of the repository, in the hook and in CI, is the Project Owner's to ask for.

---

## 11. Run log protocol

`.zazz/ephemeral/005-release-run-log.md` in the root checkout: append-only, the time from `date` in the same command that appends; one line per command of the verification with its exit code and where its output is kept.

---

## 12. Agent implementation prompt

```text
You run Step 5 of vuln-nestjs: the verification from a clean clone and the release documentation.
Worktree: /Users/michael/Dev/zazzcode/vuln-nestjs-wt/release. Branch: phase-5-release. Commit and push there only.
Specification: .zazz/specifications/005-release.md. Read AGENTS.md, then the specification whole.
The verification runs in a fresh clone of the branch, outside every worktree, with the two database caches moved aside first and put back after.
Nothing else runs on the lab's ports while the clone's suites run.
You change no code, no snapshot, and of the root manifest one line of its scripts. A command that exits nonzero is a halt.
Every command and count the documentation gains is what the clone printed. Your run log is .zazz/ephemeral/005-release-run-log.md in the main checkout, one line per command with its exit code, its time from date in the same command.
```

The Verifier Agents: after the gate, two `service-reviewer`s, one per axis of `pr-review`, each sent a brief written from the skill — the changed files, the gate's exit codes from the clone, the specification, and what is not a finding. Their findings files are `005-review-spec.md` and `005-review-standards.md` under `.zazz/ephemeral/` of the root checkout; the Lead Agent closes what is worth closing before the body is published.

---

## 13. Implementation and review changes

- 2026-11-28 — **The draft brought up to date before it is committed, by the Lead Agent.** Written ahead on the morning of 2026-11-28, when #8, #9 and #10 were still open, it named their merges as its base, the package scope as an open question, and six libraries for SC7. Since then: #11 resolved the scope (`@vcx/*`); #12 split the seven long documents and made the tables of contents; the deliverable on code files brings the checker of sizes and splits twelve files. The base gains all three; the scope gains the root manifest's `scripts` and CI's `ground-truth` job; D-3 counts A06 from the eight pins and names what the tree holds for SC7; D-7 records the pass which makes SC8's evidence whole — the builders' run logs of accounts and trading did not survive; D-8 brings the tools which a clone does not hold; AC8, AC11, AC13 and the new AC15 say so.
- 2026-11-28 — **The command written ahead of the clone, by the Lead Agent, the day the specification was committed.** `scripts/check-coverage.mjs` with its test — ten cases: a category missing is named, A06 carried by the pins, a workspace link followed, a library at one version only not named, fewer than four named fails; the minimum broken once and two cases red by name — and its wiring, the script of the root manifest, the step of CI and the row of the commands table, are committed with the specification: it depends on no deliverable still open, and on the tree of the base it passes (10 of 10 and 10 of 10 categories; six libraries). The scope gains `AGENTS.md`, one row. The clone still runs it: AC4, AC7 and AC13 are verified there.
- 2026-12-01 — **The specification brought to the branch that verifies it, by the Lead Agent, the day the verification begins.** The branch is `phase-5-release-verify` (the header says why). Its base is `main` once pull requests #15 (the code files under 400 lines) and #19 (the reader's diagrams and walkthrough) are merged, beyond the three this page named. Three things found or decided before the clone, recorded here so that the evidence and the page agree. **(a) AC8's record was 72 of 77:** the pass of 2026-11-28 did not reach five trading scenarios — SQL-001, INJECT-001, FS-004, RES-002, GQL-006 — and SQL-001's exploit test had stayed green with its flaw removed, a defect closed by #16's payload. On 2026-12-01 the five were proven in a scratch worktree at `main` with #15, and two of the pass were repeated (AUTH-001, ACCESS-008): the record is 77 of 77. **(b) AC5's counts, as built:** the four contracts sum to 77 scenarios on 65 vulnerable operations, 109 safe operations and 5 settings hardened instead of a counterpart; the plan's SC5 and the catalogue document say 121 safe operations. This branch states the counts per service in `index.md` and corrects the two. The scope gains the sentence above the commands table of `AGENTS.md`, which dates the rows and gains `pnpm size:check`'s.
- 2026-12-01 — **The review's findings, closed by the Lead Agent.** One rock: the entry above says this branch corrects the catalogue document's count of 121 safe operations, and the branch had corrected the plan's alone. The scope gains `.zazz/project/scenario-catalog.md`, whose ratio section now states the counts as built; the scenario checker reads that document for the identifiers its table rows start with, and no such row changed. Four pebbles: two rows the index of specifications held twice are gone; milestone M5 is no longer written as tagged; the step table names the branch that verified; and the count of 152 Newman requests, which no kept output printed, is counted by a command the run log holds. The review also held the clone to its first run, which reported three lint warnings: the second run, on the tip with #21 in it, reports none.

---

*End of specification.*
