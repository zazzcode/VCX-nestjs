# The package scope — Deliverable Specification

**Worktree / branch:** `VCX-nestjs-wt/scope` / `phase-3c-package-scope`
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** after Step 3 and the cleanup, before Step 5
**Deliverable:** the ten workspace packages take the lab's own name — `@vcx/*` in place of `@zazzles/exchange-*` — in every manifest, import, alias, lint rule, test, script and page; the lockfile and the hash snapshot follow by command; the one reproduction that shows the old name is re-run; and `AGENTS.md` carries the rule of file size the Project Owner decided
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-28
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** one pull request, because a package name is used everywhere or nowhere: the ten names change together, or no service builds. The Project Owner's two other decisions of about 17:00 on 2026-11-28 — documents under 400 lines, code files sized — are deliverables of their own, cut after this one, so that they split files which already carry their final names
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges
**Run log:** `.zazz/ephemeral/003c-package-scope-run-log.md` in the root checkout (ignored by Git) · **Execution tracking:** none. The pull request is the record
**Implementation coordination:** the Lead Agent works alone in the worktree — every file in scope is shared, and the implementation plan gives shared files to the lead; two Verifier Agents (`service-reviewer`), one per axis of `pr-review`, read the result · **Companion skills:** `pr-review`, `pr-builder`, `doc-check`
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** The Project Owner's decision of 2026-11-27, "Yes on the package scope `@zazzles/exchange-*` change with the rename to VCX", recorded in the handoff of 2026-11-28 16:37; the direction of about 17:00 that day that it is a deliverable of its own before Step 5; and the instruction of 17:43 to take that handoff up. **The new scope's name is the Lead Agent's proposal, `@vcx/*`.** The Project Owner overrules it in this pull request if another name is wanted: the cost is one constant and one run of the script of section 8.

**The base of the branch.** Cut from `main` at `43bafec`, which holds #6 to #10. The scope of the deliverable is `git diff origin/main...HEAD --name-only`.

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
  - [D-1 — The scope is `@vcx/*`, and the service's or library's name follows the slash](#d-1--the-scope-is-vcx-and-the-services-or-librarys-name-follows-the-slash)
  - [D-2 — One script changes every file, and three kinds of text stay out of it](#d-2--one-script-changes-every-file-and-three-kinds-of-text-stay-out-of-it)
  - [D-3 — The specifications written before keep the names of their day](#d-3--the-specifications-written-before-keep-the-names-of-their-day)
  - [D-4 — The lockfile and the hash snapshot follow by command, in the same commit as the rename](#d-4--the-lockfile-and-the-hash-snapshot-follow-by-command-in-the-same-commit-as-the-rename)
  - [D-5 — FS-004's output is re-run, and its Newman assertion follows the name](#d-5--fs-004s-output-is-re-run-and-its-newman-assertion-follows-the-name)
  - [D-6 — `AGENTS.md` carries the rule of file size from this pull request](#d-6--agentsmd-carries-the-rule-of-file-size-from-this-pull-request)
  - [D-7 — The Lead Agent works alone; two reviewers read](#d-7--the-lead-agent-works-alone-two-reviewers-read)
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

After it, the ten workspace packages are `@vcx/accounts`, `@vcx/trading`, `@vcx/notifications`, `@vcx/gateway`, `@vcx/config`, `@vcx/graphql`, `@vcx/http2`, `@vcx/internal-auth`, `@vcx/lab-data` and `@vcx/testing`, and nothing outside the specifications that record their day names the old scope. The lab behaves as it did: **no flaw is touched, no line of a service's behaviour changes, and every test keeps its name and its assertions** — where an assertion names a package, it follows the name the code now prints. `AGENTS.md` gains the rule that a document or a code file stays under about 400 lines, with the Project Owner's reason.

---

## 1. Required reading

- [AGENTS.md](../../AGENTS.md): the invariants — 1, 2, 7, 9 and 10 above all — the shared-file rule, the commands.
- [repository-layout.md](../architecture/repository-layout.md): its tree and its table of the workspace packages.
- [fs.md](../../docs/vulnerabilities/fs.md): FS-004, the one recorded output which shows a package's name; its introduction, for the conditions the reproduction names.
- [ADR-013](../architecture/decisions/ADR-013-counterpart-and-one-and-a-half-safe-per-vulnerable.md), for the form of a scoped claim: none is widened or narrowed here.
- The handoff of 2026-11-28 16:37 (`.zazz/ephemeral/services-build-HANDOFF-2026-11-28-163742.md` in the root checkout), its section "A — The package scope" and its "Direction from the Project Owner, given at about 17:00".

---

## 2. Invariants

- **INVARIANT 1 — Never "fix" a vulnerable operation.** FS-004 keeps reading the manifest it reads; its assertion still requires a file outside the reports directory to come back.
- **INVARIANT 2 — Never upgrade or remove a vulnerable dependency pin.** `pnpm install` moves no version: the lockfile's diff is read line by line.
- **INVARIANT 7 — Generated ground truth is never hand-edited.** `tests/expected-hashes.json` is rewritten by `pnpm scenario:update` alone, in the same commit as the rename that justifies it; the answer key is not touched.
- **INVARIANT 9 — Never document a command that has not been run.** FS-004's output block is replaced by what the lab printed on the renamed tree.
- **INVARIANT 10 — Names in code stay neutral.**

---

## 3. Scope

### Approved review shape

One pull request.

### Strict scope constraint

Every file this deliverable changes is one of: the 235 files `git grep -l '@zazzles/exchange-' -- . ':!.zazz/specifications'` names at `43bafec`; `tests/expected-hashes.json` (by command); `tests/expected-audit.json` (by command, and only if the registry moved); `.zazz/specifications/003c-package-scope.md`; `.zazz/specifications/README.md`. Anything else stops the work.

### In scope

| Path | New / modified | Reason |
| --- | --- | --- |
| The ten `package.json` of `apps/*` and `libs/*` | modified | `name`, and the 26 dependencies declared `workspace:*` (AC1) |
| Every file under `apps/`, `libs/`, `tests/` and the root's `package.json`, `vitest.libs.ts` that names a package | modified | Imports, aliases, and the strings of assertions (AC2) |
| `.oxlintrc.json` | modified | The five names of SC10's rule (AC7) |
| `pnpm-lock.yaml` | by command | The importers' names of workspace dependencies, and nothing else (AC3) |
| `tests/expected-hashes.json` | by command | The SHA-256 of each registered file is of the whole file, so each which imports a workspace package moves (AC4) |
| `postman/trading/VCX-nestjs.trading.postman_collection.json` | modified | FS-004's assertion, one line (D-5) |
| `docs/vulnerabilities/fs.md` | modified | FS-004's recorded output, re-run (AC8) |
| `docs/setup-and-testing.md` | modified, by hand | One sentence that quotes a run of 2026-11-26, reworded to name no module (D-2) |
| `.zazz/architecture/project.md`, `.zazz/architecture/repository-layout.md` | modified | The table and the tree as they are |
| `AGENTS.md` | modified | The filter's name in the commands paragraph; the rule of file size (AC9) |
| `.zazz/specifications/README.md`, `.zazz/specifications/003c-package-scope.md` | modified, new | The row and one sentence on the old names (AC10); this file |

### Out of scope

- **The six specifications written before** (`001-foundation.md`, `002b-trading.md`, `002c-notifications.md`, `002d-gateway.md`, `003-integration.md`, `003b-cleanup.md`): records, they keep the names of their day (D-3).
- The repository's own name as it was then, `vuln-nestjs`.
- The markers of scenarios — `zazzles-lab-marker`, `outside-zazzles.txt`, `window.__zazzles` — and the word Zazzles where it names the scanner or its skills repository: none is the package scope.
- `tests/expected-scanner-findings.json` and `catalog/catalog.json`: neither names a package.
- Every line of behaviour; every test's name, count and assertions.

---

## 4. Decisions

### D-1 — The scope is `@vcx/*`, and the service's or library's name follows the slash

**Decision.** `@zazzles/exchange-accounts` becomes `@vcx/accounts`, and so for the nine others. The word `exchange` goes with the old scope.

**Why.** Over `@zazzles/exchange-*`: the Project Owner wants the sample app named independently of the scanner, and Zazzles is the scanner's name. Over `@vcx/exchange-*`: inside the exchange's own scope the word says nothing a second time, and it stands in 385 places. Over a longer scope such as `@vulnerable-crypto-exchange`: the lab's documents call it VCX throughout. The name is a proposal; the decision to change the scope is the Project Owner's.

### D-2 — One script changes every file, and three kinds of text stay out of it

**Decision.** A script under `.zazz/ephemeral/` of the root checkout lists the files `git grep -l` names, leaves `.zazz/specifications/`, `docs/setup-and-testing.md` and the lockfile alone, and replaces the prefix in the rest — 233 files and 329 lines on the base; it throws if a file's line count changes or a file outside the list is touched. By hand: the sentence of `docs/setup-and-testing.md` which says CI "failed with `Cannot find module '@zazzles/exchange-config'` in two libraries" on 2026-11-26 — reworded to "failed with a `Cannot find module` error on the config library, in two libraries".

**Why.** Over hand edits: 385 occurrences in 241 files, and a script replaces all of them or stops. Over `sed` over the whole tree: three kinds of text must not change — the specifications (D-3); a sentence which quotes what a run printed on a past day, where the new name would be a message CI never printed; and nothing else, which is why the script's file list is `git grep`'s and is read before it runs. The reworded sentence is true on both days.

### D-3 — The specifications written before keep the names of their day

**Decision.** The six files are not renamed. `.zazz/specifications/README.md` gains one sentence: the specifications up to `003b-cleanup.md` name the workspace packages as they were until this pull request.

**Why.** Over renaming them too: a specification and its change log are the record of what was contracted and reviewed; a reviewer comparing a pull request with its specification should meet the text the review read. Over leaving a reader to guess: a grep for the old name must lead to the new one in one step.

### D-4 — The lockfile and the hash snapshot follow by command, in the same commit as the rename

**Decision.** After the script: `pnpm install` (which alone writes the lockfile), then `pnpm install --frozen-lockfile` as the proof it is exact; `pnpm scenario:update`, which alone writes `tests/expected-hashes.json`. Both in the commit of the rename. The formatter runs after the script, and its result stands: Prettier joins the import statements which the shorter name lets fit on one line — 30 files, read, and nothing but joins — before the snapshot is regenerated.

**Why.** Measured on 2026-11-28: `hashesOf` in `scripts/check-scenarios.mjs` hashes each registered file whole, so every registered file which imports a workspace package has a new SHA-256 — 99 of the 111; `pnpm scenario:check` is red until the snapshot is regenerated, and invariant 7 names the only way. The answer key carries no package name, no file content and no line number — its rows are a scenario, a path, a flag, a CWE and a scanner — so neither the rename nor the formatter's joins move it.

### D-5 — FS-004's output is re-run, and its Newman assertion follows the name

**Decision.** FS-004's vulnerable operation reads the trading service's own `package.json`, so the lab will print `"name": "@vcx/trading"`. The output block of `fs.md` is replaced by what the command prints on the renamed tree, run with the service alone on its default port, `127.0.0.1:3102`, through the lab's relay on `127.0.0.1:3202`; its sentence names that run — the day and the ports — as does the module's introduction. The Postman request's assertion, `pm.expect(body).to.include(…)` on that line, takes the new name.

**Why.** Over editing the block: invariant 9 — the module documents what the lab prints. Over leaving the assertion on the old name: it would fail. The assertion is the exploit's, and it loses nothing: a file outside the reports directory must still come back, named by the manifest the service now carries.

### D-6 — `AGENTS.md` carries the rule of file size from this pull request

**Decision.** Under its repo-specific rules, two sentences: a document or a code file stays under about 400 lines; what is split gets an index or a summary page with a table of contents, and a document of about 150 lines or more has one at its top; and the Project Owner's reason — a large single file is hard for a person to grasp, and it costs an agent its context.

**Why.** The handoff's direction: the rule is written where the conventions live, in the first pull request after the decision, so that no brief has to repeat it. Over a specification of its own: it is two sentences, and it governs the two deliverables which follow.

### D-7 — The Lead Agent works alone; two reviewers read

**Decision.** No Contributor Agent. The gate is the Lead Agent's; then one `service-reviewer` on the Spec axis and one on the Standards axis.

**Why.** Over a builder: every file in scope is shared, and the implementation plan gives shared files to the lead; the work is one script and the commands after it, which need no service's context; and the plan's usage limit stopped four agents at once twice on 2026-11-28. The independent reading is the reviewers', who see nothing of how the change was made.

---

## 5. Agent implementation rules

Commit and push to `phase-3c-package-scope` only; never merge, never touch another branch or worktree. Every command of the build runs in `/Users/michael/Dev/zazzcode/VCX-nestjs-wt/scope`; the scripts of the Lead Agent live under `.zazz/ephemeral/` of the root checkout and are given the worktree's path.

**The two shared changes by command, and only by command:** `pnpm install` after the manifests change; `pnpm scenario:update` after the rename. `tests/expected-hashes.json` is never opened for writing by hand.

**The lab's ports** are the Lead Agent's while no builder runs: the four `test:int`, then `test:e2e` and `test:api`, each when the machine is otherwise quiet.

**Before every push:** `pnpm lint` with its summary line read, `pnpm format:check`, `pnpm test`, each exit code read.

**Run log:** `.zazz/ephemeral/003c-package-scope-run-log.md` in the root checkout, append-only, the time from `date` in the same command that appends; a line per command with its exit code and its test counts, per commit with its hash and push.

**Halt conditions:** a change is needed outside section 3; a version line of the lockfile moves; `pnpm audit:check` differs from 24 advisories; `tests/expected-scanner-findings.json` or `catalog/catalog.json` shows in the diff; a test fails for a reason other than a name, or passes where the name is not in what the service printed; the same check fails three times in a row.

---

## 6. Acceptance criteria

- **AC1 — The names.** The `name` of each of the ten manifests is as section 0 lists; every dependency on a workspace package is still declared `workspace:*` — 26, counted by `grep -c 'workspace:\*' package.json apps/*/package.json libs/*/package.json` before and after. Verified by `node -e` reading the ten names, and by that count.
- **AC2 — No old name outside the records.** `git grep -n '@zazzles/exchange-'` on the tip prints lines of the six specifications of D-3, of this specification, and the one sentence of the index (AC10), and no other. Verified by that command.
- **AC3 — The lockfile moved by name only.** `git diff 43bafec..HEAD -- pnpm-lock.yaml | grep -E '^[+-]' | grep -vE '^(---|\+\+\+)'` prints only pairs of lines which differ in the package name alone; `pnpm install --frozen-lockfile` exits 0 on the tip. Verified by that command, read line by line.
- **AC4 — The ground truth.** `tests/expected-scanner-findings.json` and `catalog/catalog.json` are byte-identical to `43bafec`. `tests/expected-hashes.json` has the same 111 paths, and each changed value is the SHA-256 of the tip's file. `tests/expected-audit.json` is byte-identical to `43bafec`, or was rewritten by `pnpm audit:update` with no advisory gone and the reason in the commit. `pnpm scenario:check` and `pnpm audit:check` exit 0 on the tip. Verified by `git diff --stat 43bafec..HEAD`, by `shasum -a 256` on three changed paths against the snapshot, and by the two exit codes.
- **AC5 — The script moves no line, and the formatter's joins are all that moved.** No file changed its number of lines between the script and the formatter: 233 files, 329 lines changed and 329 added. `pnpm format` then changed 30 files, each change an import statement — or, in `tests/manifests.spec.ts`, an `expect(…)` call — joined onto one line. Verified by the script, which throws on the first line that moves, and by the formatter's diff read line by line, both in the run log.
- **AC6 — Every suite is green, with the same tests.** `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm lint` (0 warnings), `pnpm format:check`, `pnpm test`, the four `pnpm --filter @vcx/<service> test:int`, `pnpm test:e2e`, `pnpm test:api`: each exit 0 on the tip. The number of tests of `pnpm test` and of each service's `test:int` equals the number the same commands printed on `43bafec` in the same worktree before the rename, with the old filter. Verified by each exit code and the two counts side by side in the run log.
- **AC7 — SC10's rule is live under the new names.** With the line `import '@vcx/http2';` added to a file under `apps/accounts/src/`, `pnpm exec oxlint apps/accounts/src` names the file and the rule, exit 1; the line removed, exit 0. Verified by the two runs in the run log.
- **AC8 — FS-004's output is the lab's.** The output block of FS-004 in `fs.md` shows `"name": "@vcx/trading"` and is what its command printed on the tip, run under the conditions its sentence names; the sentence's date is the day of the run; no other line of the module changes. Verified by the run log's copy of the command and its output, and by the trading collection under Newman (AC6), whose FS-004 request asserts that line.
- **AC9 — `AGENTS.md`.** Its commands paragraph names `pnpm --filter @vcx/<service> test:int`; its repo-specific rules carry the rule of D-6 with the Project Owner's reason. Verified by reading.
- **AC10 — The index.** `.zazz/specifications/README.md` has this specification's row, with its pull request, and the sentence of D-3. Verified by reading.
- **AC11 — Scope.** `git diff origin/main...HEAD --name-only` lists only the paths of the strict scope constraint. Verified by that command against `git grep -l '@zazzles/exchange-' 43bafec -- . ':!.zazz/specifications'`.

---

## 7. Test strategy

No new test of the repository. A missed name is an import that fails the build, and a wrong one a suite that fails; the rule of AC7 is the linter's own, proven by breaking it once. A test which grepped the sources for the old scope would be a second mechanism for what the build already refuses, and is left out on purpose.

---

## 8. Execution sequence

1. This specification, committed first; the draft pull request opened.
2. The baseline, on `43bafec` in the worktree: `pnpm test`, then the four `test:int` with the old filter — each exit code and test count in the run log (AC6).
3. The rename, one commit: the script; the sentence of D-2 by hand; `pnpm install`, `pnpm install --frozen-lockfile`, `pnpm build`, `pnpm scenario:update`; `pnpm lint`, `pnpm format:check`, `pnpm test`; the four `test:int` with the new filter; `pnpm scenario:check`, `pnpm audit:check`; the lockfile's diff read line by line.
4. The whole lab: `pnpm test:e2e`, `pnpm test:api`.
5. FS-004's output re-run and written into `fs.md`: one commit.
6. `AGENTS.md`'s rule, the index's row and sentence: one commit.
7. AC7's proof; the gate whole; the two reviewers; CI green on the tip; the body.

The script's shape (`.zazz/ephemeral/s12-rename-scope.mjs`, a tool of the Lead Agent, not a file of the repository):

```js
const OLD = '@zazzles/exchange-';
const NEW = '@vcx/';
const KEPT = (file) =>
  file.startsWith('.zazz/specifications/') || // records of their day
  file === 'docs/setup-and-testing.md' || // a sentence which quotes CI: by hand
  file === 'pnpm-lock.yaml'; // pnpm install's to write
const files = gitGrepFiles(OLD, root).filter((file) => !KEPT(file)); // 235 on `main` at `43bafec`
for (const file of files) {
  const before = read(file, root);
  const after = before.replaceAll(OLD, NEW);
  if (lines(before) !== lines(after)) throw new Error(`${file}: a line moved`);
  write(file, root, after);
}
```

---

## 9. Definition of done

- [ ] AC1 to AC11 verified, each with what verifies it.
- [ ] The four services' `test:int`, `test:e2e` and `test:api` exit 0 on the tip, each exit code in the run log.
- [ ] `git diff origin/main...HEAD --name-only` lists only the paths of section 3.
- [ ] The two reviews read, their findings closed or recorded.
- [ ] CI green on the tip.

---

## 10. Open questions

- **OQ-1 — The scope's name.** The Project Owner decided on 2026-11-27 that the scope changes and left its name open; the Lead Agent proposed `@vcx/*`, and the Project Owner's summary of 17:43 on 2026-11-28 repeated it as a proposal without overruling it. **Treated as resolved for this build, by the Lead Agent:** the handoff's instruction is to say the proposal in the specification and let the owner overrule it here. A different name is one constant and one run of the script.

---

## 11. Run log protocol

`.zazz/ephemeral/003c-package-scope-run-log.md` in the root checkout: append-only, the time from `date` in the same command that appends; a line per command with its exit code and its counts, per commit with its hash and push.

---

## 12. Agent implementation prompt

```text
You are the Lead Agent of .zazz/specifications/003c-package-scope.md of VCX-nestjs, a deliberately vulnerable NestJS lab. The flaws are the product.
Worktree: /Users/michael/Dev/zazzcode/VCX-nestjs-wt/scope — every command of the build runs there. Your scripts and run log are under .zazz/ephemeral/ of /Users/michael/Dev/zazzcode/VCX-nestjs.
Branch: phase-3c-package-scope. Commit and push there only. Never merge, never touch another branch or worktree.
Read AGENTS.md, then the specification whole. You work alone: no Contributor Agent.
You change no line of behaviour and no assertion but by the name a package prints. The lockfile and tests/expected-hashes.json are written by pnpm install and pnpm scenario:update only.
Before every push: pnpm lint (read its summary line), pnpm format:check, pnpm test; each exit code read.
One slice, one commit, one push. The lab's ports are yours: no builder runs.
Your run log is .zazz/ephemeral/003c-package-scope-run-log.md: append-only, a line at every event, its time from date in the same command.
Halt on the conditions of section 5, and say so in the run log.
```

The Verifier Agents: after the gate, two `service-reviewer`s, one per axis of `pr-review`, each sent a brief written from the skill — the changed files, the gate's exit codes, the specification, and what is not a finding (that the application is vulnerable). Their findings files are `003c-review-spec.md` and `003c-review-standards.md` under `.zazz/ephemeral/` of the root checkout; the Lead Agent closes what is worth closing before the body is published.

---

## 13. Implementation and review changes

- 2026-11-28 — **Two points the build showed, by the Lead Agent, before the commit of the rename.** *D-2 and the skeleton of section 8:* the script leaves the lockfile out as well as the two kinds of text — `pnpm install` alone writes it — with the count of what the script rewrites. *D-4 and AC5:* the first draft held that no line moved. `pnpm format:check` was red on the script's tree: the shorter name lets the import statements of 30 files fit on one line, and Prettier joins them. The formatter's result stands, as the hook and CI require; its diff is read, and it is nothing but joins. The answer key was verified to carry no line number and is byte-identical; 99 of the 111 hashes move, not all. *D-5:* the re-run is on the service's default ports. The first draft had it on `4202` and `4212`, the ports of the first run: a service started through the test library answers health on its default port alone, because the library's client speaks HTTP/1.1 to any port outside the registry (`libs/testing/src/request.ts`) — measured by a first attempt which waited five minutes. *AC1:* the count of dependencies declared `workspace:*` is 26, not the 31 of the first draft — a sum misadded; 26 on the base and 26 after. *AC2:* the index's sentence on the old names is among the places it permits. No other acceptance criterion changes its result. The Project Owner sees both in the pull request.

---

*End of specification.*
