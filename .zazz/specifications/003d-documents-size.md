# Documents under 400 lines — Deliverable Specification

**Worktree / branch:** `vuln-nestjs-wt/docsize` / `phase-3d-documents-size`
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** after the package scope, before the code files and Step 5
**Deliverable:** every document of the repository stays under about 400 lines and is organized to be found: the four family modules and the three specifications over the line become a folder each — an index with a table of contents, and files holding the sections whole — and every other document of about 150 lines or more gains a table of contents at its top; every link follows
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-28
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** one pull request for the two places the rule reaches, `docs/` and `.zazz/`, because one script makes the tables of contents for both and one checker proves the links of both. The code files are a deliverable of their own: their splits need each service's tests, and one review which had to hold test files and documents would review neither well
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges
**Run log:** `.zazz/ephemeral/003d-documents-size-run-log.md` in the worktree (ignored by Git) · **Execution tracking:** none. The pull request is the record
**Implementation coordination:** one Contributor Agent (`general-purpose`, GLM 5.4), alone in its worktree, working by script; the Lead Agent gates, merges `main` in and reads the proofs; two Verifier Agents (`service-reviewer`), one per axis of `pr-review` · **Companion skills:** `doc-check`, `pr-review`, `pr-builder`
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** The Project Owner's decision of about 17:00 on 2026-11-28: "Let's try to keep document length under 400 lines and organize, and also create index or summary md docs with table of contents", with the reason — a large single file is hard for a person to grasp, and it costs an agent its context. It is recorded in the handoff of 16:37 of that day, it stands in `AGENTS.md` since pull request #11, and the instruction of 17:43 was to take the handoff up. It overrules the recorded acceptances of the lengths of `access.md`, `gql.md`, `logic.md`, `sql.md`, `001-foundation.md` made on 2026-11-28.

**The base of the branch.** Cut from `main` at `43bafec`. #11 (the package scope) is open beside it and changes the length of no document; when it is merged, the Lead Agent merges `main` into this branch, the script of D-5 runs once more for `003c-package-scope.md`, which arrives with it, and #11's row is kept in the specifications' index. The scope of the deliverable is `git diff origin/main...HEAD --name-only`.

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
  - [D-1 — A family module over the line becomes a folder: an index, and one file per scenario](#d-1--a-family-module-over-the-line-becomes-a-folder-an-index-and-one-file-per-scenario)
  - [D-2 — The four over the line are split; the sixteen under it stay one module each](#d-2--the-four-over-the-line-are-split-the-sixteen-under-it-stay-one-module-each)
  - [D-3 — A specification over the line becomes a folder: an index, and six files by section group](#d-3--a-specification-over-the-line-becomes-a-folder-an-index-and-six-files-by-section-group)
  - [D-4 — A moved section keeps its text and its anchors; its heading level follows its file](#d-4--a-moved-section-keeps-its-text-and-its-anchors-its-heading-level-follows-its-file)
  - [D-5 — A table of contents lists the second- and third-level headings, and stands before the first section](#d-5--a-table-of-contents-lists-the-second--and-third-level-headings-and-stands-before-the-first-section)
  - [D-6 — Every change is made by script and proven by a comparison of lines](#d-6--every-change-is-made-by-script-and-proven-by-a-comparison-of-lines)
  - [D-7 — The documents vendored from upstream are left alone](#d-7--the-documents-vendored-from-upstream-are-left-alone)
  - [D-8 — A record changes by its links only](#d-8--a-record-changes-by-its-links-only)
  - [D-9 — The durable check belongs to the deliverable on code files](#d-9--the-durable-check-belongs-to-the-deliverable-on-code-files)
  - [D-10 — The catalogue's schema admits both shapes of a documentation path](#d-10--the-catalogues-schema-admits-both-shapes-of-a-documentation-path)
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

After it, no document tracked outside `.agents/skills/` is 400 lines or more. A family module over the line is a folder: `README.md`, with the family's introduction and a table of contents, and one file per scenario. A specification over the line is a folder: `README.md` and six files by section group. Every other document of about 150 lines or more opens with a table of contents. Every link of the repository resolves. **No sentence of a scenario changes**: no reproduction is re-run and none needs to be, because no command, no output and no wording of a module moves — a line changes only its heading level, its file or the relative path of a link.

---

## 1. Required reading

- [AGENTS.md](../../AGENTS.md): the invariants — 9 and 10 above all; its repo-specific rules, where the rule of file size stands.
- [003a-vulnerability-docs.md](003a-vulnerability-docs.md): D-7 and AC10 — the one shape of a scenario, its sections and anchors, which this deliverable carries from file to file unchanged.
- [index.md](../../docs/vulnerabilities/index.md): "How each scenario is documented" and its table of sections and anchors.
- The handoff of 2026-11-28 16:37 (`.zazz/ephemeral/services-build-HANDOFF-2026-11-28-163742.md` in the root checkout): its section "B — Documents under 400 lines".
- The first round's checks, kept under `.zazz/ephemeral/wt-archive/docs/` of the root checkout (`003a-check-sections.mjs`, `003a-check-links.mjs`, `003a-check-paths.mjs`, `003a-check-kept-all.mjs`): the models of this deliverable's proofs.

---

## 2. Invariants

- **INVARIANT 7 — Generated ground truth is never hand-edited.** The catalogue's `documentation` fields are rewritten by script and nothing in the three snapshots moves.
- **INVARIANT 9 — Never document a command that has not been run.** Every fenced line of a module is carried as it stands; none is written anew.
- **INVARIANT 10 — Names in code stay neutral.** A file is named for its scenario or its sections.

---

## 3. Scope

### Approved review shape

One pull request.

### Strict scope constraint

Every file this deliverable changes, adds or removes is Markdown under `docs/` or `.zazz/`, `catalog/catalog.json`, `catalog/catalog.schema.json` (the pattern of an entry's `documentation` alone), `scripts/check-scenarios.spec.ts` (one case, under its block `the schema`), or — the tools of the round, never committed — a script or a record under `.zazz/ephemeral/` of the worktree. Anything else stops the work.

### In scope

| Path | New / modified / removed | Reason |
| --- | --- | --- |
| `docs/vulnerabilities/{access,gql,logic,sql}.md` | removed | The four family modules over the line (D-1) |
| `docs/vulnerabilities/{access,gql,logic,sql}/README.md` and `<ID>.md` for each of their 29 scenarios | new | The index; one file per scenario (D-1, D-4) |
| `docs/vulnerabilities/index.md` | modified | Its 33 links to the four modules; "How each scenario is documented"; its own table of contents |
| `docs/README.md` | modified | The row of the family modules |
| `catalog/catalog.json` | modified, by script | The `documentation` of the 29 entries: the scenario's file |
| `catalog/catalog.schema.json` | modified, by hand | The pattern of `documentation` admits both shapes (D-10) |
| `scripts/check-scenarios.spec.ts` | modified | One case which asserts the pattern (D-10, AC4) |
| `.zazz/project/scenario-catalog.md` | modified | The one `documentation` value of its example entry; its table of contents |
| `.zazz/specifications/{001-foundation,002c-notifications,003-integration}.md` | removed | The three specifications over the line (D-3) |
| `.zazz/specifications/{001-foundation,002c-notifications,003-integration}/README.md` and their six files | new | The index and the six section groups |
| The four files which link to one of the three by a Markdown link: `003b-cleanup.md`, `003a-vulnerability-docs.md`, `.zazz/specifications/README.md`, `.zazz/project/services/notifications.md`; the three links between the three specifications; and the 85 same-file anchor links inside them (73 and 12) | modified | Their targets moved: a link to a file, to its index or to the part which holds its heading (D-8) |
| Every other document of about 150 lines or more under `docs/` and `.zazz/`, and the root's `README.md` and `AGENTS.md` if they reach it | modified | A table of contents before the first section, and no other line (D-5) |
| `.zazz/specifications/README.md`, `.zazz/specifications/003d-documents-size.md` | modified, new | This specification's row; this file |

### Out of scope

- **The sixteen family modules under the line**, `auth.md` to `xss.md`: they stay one module each (D-2).
- **Everything under `.agents/skills/`**, which is vendored from upstream: `spec-builder/SKILL.md` (762 lines) and its `regular-specification-template.md` (557) among them (D-7).
- Every file of code, of tests, of scripts; `pnpm-lock.yaml`; the three snapshots under `tests/`.
- The nine specifications under the line; `.zazz/ephemeral/`, which Git ignores.
- A checker of the repository which fails on a document over the line: it comes with the deliverable on code files, for documents and code together (D-9).
- The stale status lines of `docs/README.md` and the counts of `docs/setup-and-testing.md`: the release step, which produces them from a clean clone.

---

## 4. Decisions

### D-1 — A family module over the line becomes a folder: an index, and one file per scenario

**Decision.** For each of `access`, `gql`, `logic`, `sql`: the folder `docs/vulnerabilities/<family>/` holds `README.md` — the module's title line and its introduction, verbatim, then `## Contents` and a table with one row per scenario (`[<ID>](<ID>.md)` and the title of its heading) — and `<ID>.md` for each scenario, named by the scenario's ID in capitals: the scenario's section from its anchor `<a id="<id>"></a>` to the last line before the next scenario's anchor, whole.

**Why.** Over splitting by service: `access.md` holds three services, `gql.md` two; a reader looks for a scenario, and an agent is sent for one — one scenario, one file, is the smallest context which answers. Over two parts: a cut at a line count lands inside a scenario. The largest section is 174 lines (GQL-007) and the next 114 (LOGIC-005); GQL-007's file alone, of the twenty-nine, reaches the line of D-5 and has a table of contents of its five sections.

### D-2 — The four over the line are split; the sixteen under it stay one module each

**Decision.** Only `access.md` (638 lines), `gql.md` (541), `logic.md` (429) and `sql.md` (427) become folders.

**Why.** The rule of the Project Owner is the line; the sixteen others are under it, the build of the scenarios is complete, and a module of 160 to 320 lines with a table of contents of its scenarios is readable as one. Over one shape for all twenty: that moves sixty-eight scenarios which break no rule, and it is harder to undo than to do — the script of D-1 makes a folder of any module in one run, so the choice is put to the Project Owner in the pull request.

### D-3 — A specification over the line becomes a folder: an index, and six files by section group

**Decision.** For each of `001-foundation`, `002c-notifications`, `003-integration`: the folder `.zazz/specifications/<number>-<slug>/` holds `README.md` — the header block and section 0, verbatim, then `## Contents` and a table of the six files — and the six files below. A section is never cut.

| File | Sections | What it holds | Lines, the longest of the three |
| --- | --- | --- | --- |
| `01-reading-and-scope.md` | 1, 2, 3 | Required reading, invariants, scope | 138 |
| `02-decisions-and-rules.md` | 4, 5 | Decisions, agent implementation rules | 202 |
| `03-criteria-and-tests.md` | 6, 7 | Acceptance criteria, test strategy | 142 |
| `04-execution-sequence.md` | 8 | The TDD entry point and the execution sequence | 201 |
| `05-completion-and-prompt.md` | 9, 10, 11, 12 | Definition of done, open questions, run log protocol, agent implementation prompt | 106 |
| `06-change-log.md` | 13 | The implementation and review change log, whole | 64 |

**Why.** Over one file per section: thirteen files for a 451-line document is harder to find than six, and sections 9 to 12 are six to sixteen lines each. Over two files: section 8 alone is 201 lines and sits with sections which double it. The change log is its own file, whole, as the handoff directs: it is the record a reviewer reads last and all at once.

### D-4 — A moved section keeps its text and its anchors; its heading level follows its file

**Decision.** In a file of a scenario the heading `## <ID> — …` becomes `# <ID> — …` and each `### <ID> — …` becomes `## <ID> — …`. Every explicit anchor stays on its own line above its heading. Every other line is carried as it stands. A file of a scenario opens with its heading and one line, `*Part of [`<FAMILY>` — …](README.md).*`, the family's title. A part of a specification opens with `# <number>-<slug>, part <n> — <names>` and `*Sections … of the specification's [index](README.md).*`. Three links gain `../` for the folder they now sit in: `gql.md:408`, `logic.md:5`, `sql.md:15` of the base.

**Why.** Over keeping `##` as a file's first heading: a file which begins at the second level skips one, which the first round's check refuses. Over rewriting anchors: 462 anchors are what every deep link uses; they are not touched, so `index.md` and the catalogue change a path and nothing else.

### D-5 — A table of contents lists the second- and third-level headings, and stands before the first section

**Decision.** In every other document of about 150 lines or more (28 on the base, this specification the 29th): immediately before the first `## ` heading, outside every fence — a blank line, `## Contents`, a blank line, one line per `## ` heading of the document and, indented, one per `### ` heading under it, a blank line. In a family module, the `## ` headings alone: its scenarios. A line links to the explicit anchor above the heading where there is one, and otherwise to the heading's anchor as GitHub computes it. `## Contents` is not listed. No other line changes.

**Why.** Over the explicit anchors of the first round everywhere: 219 links of `.zazz/` and `docs/` already rely on GitHub's anchors of headings, and a function which computes those anchors is proven against them. Over the third level in a family module: five fixed sub-sections per scenario would make a table of contents longer than the introduction. Over a place after the introduction: one rule for every document is the one a reader can predict.

### D-6 — Every change is made by script and proven by a comparison of lines

**Decision.** The proofs, each a script under `.zazz/ephemeral/` of the worktree, each tried first on a planted loss (AC10):

1. **Kept whole.** For each of the seven documents: the lines of the old file (`git show <base>:<path>`), read with D-4's changes of heading level and of three link paths, equal as a multiset — blank lines aside — the lines of the new files which are not the index, the title line of a part, a pointer line of D-4, or a row of the table of contents.
2. **Fenced lines.** The lines inside fences of each old document are the same set as those of its new files: 259 for the four modules, counted on the base.
3. **Anchors.** Every explicit anchor of an old document appears exactly once in its new files, on its own line above a heading: 174 for the four modules.
4. **Links.** Every relative link of every tracked Markdown file outside `.agents/` resolves: its file exists, and its anchor is an explicit anchor of the target or the computed anchor of one of its headings. The 219 of the base first, as the proof of the computing function.
5. **Lengths.** No document outside `.agents/` is 400 lines or more; every table of contents is where D-5 puts it and lists what D-5 lists.

**Why.** Over reading: 2,300 lines move, and a line read is a line possibly mistaken; a line counted is not. A check which was never seen to fail proves nothing — the first round's checks were tried on thirteen planted losses before they were trusted.

### D-7 — The documents vendored from upstream are left alone

**Decision.** Nothing under `.agents/skills/` is split or given a table of contents.

**Why.** A split of our copy is lost at the next vendoring, and the two files over the line are upstream's. Put to the Project Owner in the pull request: to ask upstream, or to accept our copy as it is.

### D-8 — A record changes by its links only

**Decision.** In the specifications written before this one, and in the service contracts, a link whose target moved is rewritten and nothing else is.

**Why.** A specification and its change log are the record of what was contracted and reviewed. A link which no longer resolves is a defect of this deliverable; a sentence of a record is not this deliverable's to improve.

### D-9 — The durable check belongs to the deliverable on code files

**Decision.** The proof that no document is over the line is a command in this specification's AC1 and in the run log. A script of the repository which fails on a file over the line — a document or a code file — comes with the next deliverable, which is about code files.

**Why.** One rule, one checker: two checkers of one rule written in two pull requests would differ by the time the second landed.

### D-10 — The catalogue's schema admits both shapes of a documentation path

**Decision.** The pattern of an entry's `documentation` becomes `^docs/vulnerabilities/([a-z0-9-]+|[a-z0-9-]+/[A-Z]+-[0-9]{3})\.md$` — a family module which stays (`<family>.md`) or a file of a scenario (`<family>/<ID>.md`); never the index of a family, which documents no scenario of its own. One case in `scripts/check-scenarios.spec.ts`, under `the schema`, asserts it through `validateAgainst`: a module which stays is admitted, a file of a scenario is admitted, `docs/vulnerabilities/access/README.md` is refused — written first and seen red against the pattern of the base, then green.

**Why.** The first draft listed the catalogue and not the schema it is held to; `pnpm scenario:check` validates every entry against it, and a value it refuses is a red check. Over widening the pattern to any path under the folder: a pattern is a rule, and the rule is that an entry's documentation is its module or its own file. Over no case in the specification: the pattern of `documentation` had none, and a rule without a test is a reading.

---

## 5. Agent implementation rules

Commit and push to `phase-3d-documents-size` only; never merge, never touch another branch or worktree. Every command runs in `/Users/michael/Dev/zazzcode/vuln-nestjs-wt/docsize`; scripts and records live under its `.zazz/ephemeral/`.

**No port of the lab is needed.** Nothing is started, nothing is re-run: invariant 9 is kept by carrying every line.

**One document, one commit, one push** — a family, a specification, a folder of tables of contents — each green in its own checks before its push. The pre-push hook lints, formats and runs the unit tests; it reads nothing under `docs/` or `.zazz/`, so the scripts of D-6 are the gate of each commit. Fifteen minutes at most between pushes; before the turn ends for any reason, commit and push everything and append "Where I stopped".

**`doc-check`** is run over the documents changed before each commit of documentation, as its skill says; its output is in the run log.

**Run log:** `.zazz/ephemeral/003d-documents-size-run-log.md`, append-only, the time from `date` in the same command that appends: `echo "$(date '+%Y-%m-%d %H:%M') — …" >> .zazz/ephemeral/003d-documents-size-run-log.md`. The first line before the reading begins, within five minutes; a line per script with its output, per proof, per commit with its hash and push.

**Halt conditions:** a change is needed outside section 3; a line must change which is not of the four kinds of D-4 and D-5; a proof cannot be made to fail on its planted loss; `pnpm scenario:check` is red after the catalogue's rewrite; a snapshot or the lockfile shows in `git status`; the same proof fails three times in a row.

---

## 6. Acceptance criteria

- **AC1 — No document over the line.** `git ls-files -z '*.md' ':!.agents/*' | xargs -0 wc -l | grep -v ' total$' | awk '$1>=400'` prints nothing on the tip. Verified by that command.
- **AC2 — The four families.** For each of `access`, `gql`, `logic`, `sql`: `docs/vulnerabilities/<family>/` holds `README.md` and one file per scenario, named `<ID>.md`; the README holds the old module's title and introduction verbatim and a table of one row per scenario; each file of a scenario holds its section as D-1 and D-4 give it. Verified by proofs 1, 2 and 3, their outputs in the run log: the old module's lines all placed, 259 fenced lines the same set, 174 anchors each once.
- **AC3 — The three specifications.** For each: `README.md` holds the header block and section 0 verbatim and a table of the six files; the six files are as the table of D-3, each section whole, section 13 alone in its file. Verified by proof 1, and by `git ls-files .zazz/specifications/<folder>` listing seven files.
- **AC4 — The catalogue and the ground truth.** The `documentation` of each of the 29 entries is `docs/vulnerabilities/<family>/<ID>.md`; `pnpm scenario:check` exits 0; `tests/expected-hashes.json`, `tests/expected-scanner-findings.json`, `tests/expected-audit.json` and `pnpm-lock.yaml` are byte-identical to the base. The schema's pattern is that of D-10; the case of `scripts/check-scenarios.spec.ts` is red with the pattern of the base and green with the new one, both runs in the run log; with a value planted in one entry which the pattern must refuse — the index of a family — `pnpm scenario:check` is red; restored, green. Verified by a script which compares the catalogue's `id` with the file it names, and by `git diff <base>..HEAD --stat -- tests pnpm-lock.yaml` printing nothing.
- **AC5 — Every link resolves.** Proof 4 exits 0 on the tip; its count of links is in the run log, with the count of the base's 219 which resolve under the computing function. Verified by that run.
- **AC6 — The tables of contents.** Every document outside `.agents/` of 150 lines or more which is not the index of a split document has a table of contents as D-5 gives it, and no other line of it changed: `git diff <base>..HEAD -- <document>` shows only added lines. Verified by proof 5 over the list of AC1's command with `150` for `400`.
- **AC7 — The pages which describe the shape.** `index.md`'s "How each scenario is documented" says that a family is one module or a folder with an index and one file per scenario, and that the sections and anchors are the same in both; `docs/README.md`'s row says the same; the example entry of the scenario catalogue document names a file of a scenario. Verified by reading.
- **AC8 — Scope.** `git diff origin/main...HEAD --name-only` lists only Markdown under `docs/` and `.zazz/`, `catalog/catalog.json`, `catalog/catalog.schema.json` and `scripts/check-scenarios.spec.ts`. Verified by that command.
- **AC9 — Clean.** `pnpm lint` (0 warnings), `pnpm format:check`, `pnpm test`, `pnpm scenario:check`, `pnpm audit:check`: each exit 0 on the tip; `doc-check` over the documents changed, its output in the run log.
- **AC10 — The proofs can fail.** Each of the five scripts reports the loss planted for it — a line removed from a file of a scenario, a fenced line altered, an anchor dropped, a link broken, a heading added to a document and not to its table of contents — and passes again with the loss undone, with nothing of the planting left in `git status`. Verified by the ten runs in the run log.
- **AC11 — This specification.** Under 400 lines, with its table of contents, and its row in the specifications' index with its pull request.

---

## 7. Test strategy

No test of the repository. The proofs are the five scripts of D-6, tools of the round under `.zazz/ephemeral/`, their outputs in the run log; a link checker and a size checker of the repository are left to the deliverable on code files and to the release step (D-9).

---

## 8. Execution sequence

1. This specification, committed first; the draft pull request opened by the Lead Agent.
2. The scripts, written and proven on their planted losses before any document moves (AC10): the split of a family module, the split of a specification, the table of contents, and the five proofs. One commit is not needed: they are not files of the repository.
3. One family at a time, the shortest first — `logic`, `sql`, `gql`, `access`: the folder; the 6 to 11 links of `index.md`; the `documentation` of its entries in the catalogue; proofs 1 to 4; `pnpm scenario:check`. One commit, one push per family.
4. One specification at a time, the shortest first — `003-integration`, `001-foundation`, `002c-notifications`: the folder; the links to it; proofs 1 to 4. A part of 150 lines or more has its table of contents in the same commit as its specification (AC6). One commit, one push each.
5. The three pages of AC7: one commit.
6. The tables of contents, one folder at a time — `docs/`, `.zazz/architecture/`, `.zazz/project/`, `.zazz/specifications/` (this specification among them) — with proof 5 and proof 4. One commit, one push each.
7. `doc-check`; the five proofs on the tip; AC1 and AC8; the report; "Where I stopped".
8. The Lead Agent: the gate; `main` merged in when #11 is merged, then the script of D-5 once more; the two reviews; CI; the body.

The shape of a family's index:

```markdown
# `ACCESS` — authorization

<the introduction, verbatim>

## Contents

| Scenario | What it is |
| --- | --- |
| [ACCESS-001](ACCESS-001.md) | another account by identifier, with no ownership check |
```

The shape of a file of a scenario:

```markdown
# ACCESS-001 — another account by identifier, with no ownership check

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-001-agent"></a>
## ACCESS-001 — agent reference
…
```

---

## 9. Definition of done

- [ ] AC1 to AC11 verified, each with what verifies it.
- [ ] The five proofs green on the tip, and each seen red on its planted loss.
- [ ] `git diff origin/main...HEAD --name-only` lists only the paths of section 3.
- [ ] The report written; the run log current.
- [ ] CI green on the tip.

---

## 10. Open questions

- **OQ-1 — One shape for the twenty families?** The sixteen modules under the line stay files (D-2). Treated as resolved for this build by the Lead Agent, on the letter of the rule; the Project Owner may ask for the same script to make folders of the sixteen, in this pull request or the next.
- **OQ-2 — The vendored skill files over the line.** Left as they are (D-7); the Project Owner's to put to upstream or to accept.

---

## 11. Run log protocol

`.zazz/ephemeral/003d-documents-size-run-log.md` in the worktree: append-only, the time from `date` in the same command that appends; a line per script with its output, per proof with its count, per commit with its hash and push.

---

## 12. Agent implementation prompt

```text
You are the Contributor Agent of .zazz/specifications/003d-documents-size.md of vuln-nestjs, a deliberately vulnerable NestJS lab.
Worktree: /Users/michael/Dev/zazzcode/vuln-nestjs-wt/docsize — every command and file path is inside it.
Branch: phase-3d-documents-size. Commit and push there only. Never merge, never touch another branch or worktree.
Read AGENTS.md, then the specification whole, then its section 1. You work by script: nothing is moved or written by hand, and every script lives under .zazz/ephemeral/ of the worktree.
You start nothing: no lab, no service, no test which takes a port. No sentence, command or output of a scenario changes.
One document, one commit, one push; fifteen minutes at most between pushes. Before every push, the proofs of D-6 green on the tree being pushed.
Your run log is .zazz/ephemeral/003d-documents-size-run-log.md: append-only, its first line within five minutes, a line at every event, its time from date in the same command.
Before you stop, for any reason: commit and push everything, and append "Where I stopped".
Halt on the conditions of section 5, and say so in the run log.
```

The Verifier Agents: after the gate, two `service-reviewer`s, one per axis of `pr-review`, each sent a brief written from the skill — the changed files, the gate's exit codes, the proofs' outputs, the specification, and what is not a finding. Their findings files are `003d-review-spec.md` and `003d-review-standards.md` under `.zazz/ephemeral/` of the worktree; the Lead Agent closes what is worth closing before the body is published.

---

## 13. Implementation and review changes

- 2026-11-28 — **Four corrections of the survey, by the documentation agent, accepted by the Lead Agent before the first document moved.** D-1: the largest section of a scenario is 174 lines (GQL-007), not 104 — the first draft measured between consecutive headings and never a file's last section; GQL-007's file has a table of contents under D-5. Section 3: four files link to the three specifications, three links run between them, and 85 same-file anchor links stand inside them; the first draft's thirteen counted mentions. `docs/README.md` is under the line of D-5. Section 8: a part of 150 lines or more has its table of contents with its specification. No acceptance criterion changes its result.
- 2026-11-28 — **The catalogue's schema, by the Lead Agent, on the documentation agent's halt.** Before any tracked file changed, the agent stopped: `catalog/catalog.schema.json` pinned an entry's `documentation` to a flat module, which refuses every value AC4 asks for, and section 3 did not name the file. D-10 and AC4 now say what this entry says; section 3 gains the schema and the one case of the checker's specification which asserts it. No other acceptance criterion changes its result; AC8 lists the two files with section 3, as its own command shows them.

---

*End of specification.*
