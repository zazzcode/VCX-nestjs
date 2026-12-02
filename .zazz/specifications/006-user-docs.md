# The user-facing diagrams and Postman walkthrough — Deliverable Specification

**Worktree / branch:** `.claude/worktrees/keen-meninsky-9f482c` / `phase-6b-user-docs`
**Feature:** VCX, the deliberately vulnerable NestJS lab · **Milestone:** the documentation pass, after the per-service docs (phase-6-service-docs, [pull request 18](https://github.com/zazzcode/vuln-nestjs/pull/18))
**Deliverable:** two user-facing additions to `docs/` — a visual topology and cross-service **attack-path** view (Mermaid), and a single consolidated **"demonstrating vulnerabilities with Postman"** walkthrough
**Project Owner / Deliverable Owner:** the Project Owner · **Drafted:** 2026-11-29
**Delivery topology:** single-deliverable branch · **Review artifact:** one draft pull request to `main`
**Approved review shape:** one PR
**Decomposition rationale:** both additions are documentation only, they share the same readers (someone meeting the lab and wanting to *see* its shape and *drive* it), and they cross-link each other; one reviewer reads them together. A stack was rejected — neither file depends on a commit of the other; sibling PRs were rejected — two tiny docs PRs are more review overhead than one. This deliverable deliberately does **not** sit on `phase-3e-code-file-size` (PR #15): it is cut from `origin/main` so its diff never shows that in-flight work.
**Integration branch:** `main` · **Merge policy:** PR review required — the agent commits and pushes this branch only. The Project Owner merges.
**Run log:** `.zazz/ephemeral/006-user-docs-run-log.md` in the worktree (ignored by Git) · **Execution tracking:** none. The pull request is the record.
**Implementation coordination:** one Lead Agent, alone in its worktree.
**Companion skills:** `doc-check`, `pr-builder`.
**Standards:** none adopted. `AGENTS.md` stands in for the index.

**Greenlight.** Requested 2026-11-29: a visual cross-service attack diagram and a consolidated Postman demonstration guide, as the two remaining gaps after the overview and per-service docs merged. Both are genuine gaps — `docs/` holds no diagrams today, and Postman usage is scattered across `setup-and-testing.md` and the per-scenario write-ups.

**The base of the branch.** Cut from `b5c909d` on `origin/main` (the merge of [pull request 18](https://github.com/zazzcode/vuln-nestjs/pull/18)). The scope of this deliverable is `git diff main --name-only`.

---

## Contents

- [0. Capability](#0-capability)
- [1. Required reading](#1-required-reading)
- [2. Invariants](#2-invariants)
- [3. Scope](#3-scope)
- [4. Decisions](#4-decisions)
- [5. Agent implementation rules](#5-agent-implementation-rules)
- [6. Acceptance criteria](#6-acceptance-criteria)
- [7. Test strategy](#7-test-strategy)
- [8. Execution sequence](#8-execution-sequence)
- [9. Definition of done](#9-definition-of-done)
- [10. Open questions](#10-open-questions)
- [11. Run log protocol](#11-run-log-protocol)
- [12. Implementation and review changes](#12-implementation-and-review-changes)

---

## 0. Capability

Two additions to the reader-facing documentation, both committed Markdown reviewed in one draft pull request:

1. **Diagrams.** `docs/architecture.md` gains Mermaid diagrams of the runtime topology (client → gateway → the HTTP/1.1 relays → the four services and their stores) and of a federated query, so a reader sees the star shape the prose describes. A new `docs/vulnerabilities/attack-paths.md` holds the cross-service view: how one client call to the gateway reaches a *different* downstream service, and how that path is what an exploit traverses — with at least one Mermaid **sequence** diagram tracing a concrete catalogued scenario (SSRF-001, and SSRF-003 named beside it) from the client through the gateway into `notifications` and on to a sibling service's internal endpoint, and how the protected counterpart breaks the same path.

2. **Postman walkthrough.** A new `docs/demonstrating-with-postman.md` consolidates, in one place, how to start the lab and the relay ports, import the environment and the four collections, run them under Newman, and drive **one vulnerable operation beside its safe counterpart end to end** (SSRF-001), using only the harmless markers (`42`, `zazzles-lab-marker`) and fake tokens.

Both are cross-linked from `docs/README.md` and `docs/overview.md`; the walkthrough is also linked from `docs/setup-and-testing.md` and `docs/vulnerabilities/index.md`. **No code changes. No flaw is fixed, and none is documented as fixed.** Every command shown is run during implementation before it is written.

---

## 1. Required reading

- [AGENTS.md](../../AGENTS.md): the invariants — 1 (never fix a flaw), 5 (safety rails), 9 (never document an un-run command), 10 (neutral names) above all — the documentation model, and the ~400-line file rule with a table of contents for any document of ~150 lines or more.
- [docs/architecture.md](../../docs/architecture.md): "Services", "How they talk", "The important flows", "Deliberate weaknesses in the design itself".
- [docs/overview.md](../../docs/overview.md): "The gateway", "The HTTP/1.1 relays", "The ephemeral lifecycle".
- [docs/setup-and-testing.md](../../docs/setup-and-testing.md): sections 3 (start/stop), 4 (why there are relays), 5 (exercise by hand), 6 (run the tests) — the existing, already-run Postman/Newman evidence this walkthrough consolidates and must not contradict.
- [docs/vulnerabilities/ssrf.md](../../docs/vulnerabilities/ssrf.md): SSRF-001 and SSRF-003 — source, flow, counterparts, the already-run reproductions, and the Postman request names.
- [docs/vulnerabilities/index.md](../../docs/vulnerabilities/index.md): "How each scenario is documented" (the Postman reproduction convention), "Scoring a scanner".
- [catalog/catalog.json](../../catalog/catalog.json): the SSRF entries, to confirm source paths, counterpart files and the Postman request names cited in the diagrams and the walkthrough.
- [postman/](../../postman/local.postman_environment.json) and the four collections — the request names the walkthrough points at.

---

## 2. Invariants

These are load-bearing and must hold verbatim.

### INVARIANT 1 — No flaw is fixed, and none is shown as fixed

Documentation only. The diagrams and the walkthrough describe the lab as it is. A protected counterpart is presented as a **scoped** claim ("this pattern defeats this flaw for identical input"), never as "secure in general" (AGENTS.md invariants 1 and 3).

### INVARIANT 2 — No un-run command, no invented output

Every command and every response body shown in the walkthrough is run against the lab during implementation and pasted as it came back, or is cited to the already-run evidence in `setup-and-testing.md` / `ssrf.md` with its source named (AGENTS.md invariant 9). No output is written from memory.

### INVARIANT 3 — Safety rails and neutral names

Only loopback addresses, fake tokens and the harmless markers `42` and `zazzles-lab-marker` appear. No real credentials, hosts or files. Prose names the flaw; the lab's own identifiers and paths stay neutral (AGENTS.md invariants 5 and 10).

### INVARIANT 4 — Does not disturb in-flight work

This branch is cut from `origin/main`, not from `phase-3e-code-file-size` (PR #15) or any other open branch. Its diff contains only the files in §3.

---

## 3. Scope

### Approved review shape

One draft pull request to `main`. If implementation surfaces a need to split or to touch files outside §3, stop, surface to the Deliverable Owner, update this section in place, and record it in §12.

### Strict scope constraint

Every file modification lives under `docs/` plus this specification under `.zazz/specifications/`. No change to `apps/`, `libs/`, `catalog/`, `tests/`, `postman/`, `scripts/`, or the root configuration. The Postman collections are read, never edited.

### In scope

| Path | New / Modified | Reason |
| --- | --- | --- |
| `.zazz/specifications/006-user-docs.md` | New | This specification |
| `docs/architecture.md` | Modified | Add the topology and federated-query Mermaid diagrams and a table of contents; add a pointer to `attack-paths.md` |
| `docs/vulnerabilities/attack-paths.md` | New | The cross-service attack-path view with a sequence diagram tracing SSRF-001 |
| `docs/demonstrating-with-postman.md` | New | The consolidated Postman walkthrough |
| `docs/README.md` | Modified | Index rows for the two new docs |
| `docs/overview.md` | Modified | "Where to go next" links to the attack-path view and the Postman walkthrough |
| `docs/setup-and-testing.md` | Modified | One pointer from the Postman section to the consolidated walkthrough |
| `docs/vulnerabilities/index.md` | Modified | One pointer, from the Postman reproduction convention, to the walkthrough; one row for `attack-paths.md` |
| `.zazz/specifications/README.md` | Modified | One index row for this specification |
| `docs/vulnerabilities/ssrf.md` | Modified | One route: the gateway serves GraphQL at `/graphql`, where this write-up said `/api/v1/graphql` — the error the two new pages had copied (§12, 2026-12-01) |

### Out of scope

- Editing each of the ~20 per-family write-ups to add a walkthrough link. The pointer is placed once, from `index.md`'s description of the Postman convention, which every family module already follows — reaching the reader without a 20-file diff that would collide with other doc work. (D-4.)
- Any image file. Diagrams are Mermaid fenced blocks, which GitHub renders. (D-2.)
- Any new Postman request or collection change. The walkthrough drives the requests that already exist.
- Re-running or re-snapshotting ground truth: this deliverable generates none.

---

## 4. Decisions

### D-1 — Two docs, one deliverable, one PR

**Decision.** The diagrams and the Postman walkthrough ship together in one draft PR.

**Why.** They share readers and cross-reference each other (the attack-path diagram's scenario is the walkthrough's worked example). Two separate PRs would review the same SSRF-001 path twice. Rejected: sibling PRs (overhead), a stack (no dependency between the two files).

### D-2 — Mermaid, not image files

**Decision.** Every diagram is a Mermaid fenced code block in Markdown.

**Why.** The repo's documentation model is committed Markdown reviewed in pull requests; GitHub renders Mermaid inline, and `.zazz/architecture/` already uses it (`project.md`, `security-model.md`). An image is a binary blob a reviewer cannot read in a diff and that drifts from the code silently. Rejected: committed SVG/PNG.

### D-3 — The cross-service path lives under `docs/vulnerabilities/`, the topology in `architecture.md`

**Decision.** The runtime topology and federated-query diagrams go into `docs/architecture.md` (how the system is built). The cross-service **attack** view — the same topology read as an exploit path — is a new `docs/vulnerabilities/attack-paths.md`.

**Why.** It matches the existing split the docs already make between "how it is put together" (architecture) and "the weaknesses" (vulnerabilities). It also keeps `architecture.md` a summary page rather than loading it with exploit narrative, and keeps every file well under the ~400-line limit. The task allowed either location or both; this uses both, each for what it fits.

### D-4 — One walkthrough pointer, from `index.md`, not twenty family edits

**Decision.** The walkthrough is linked from `setup-and-testing.md` and from `index.md`'s description of the per-scenario Postman convention, not by editing each family module.

**Why.** Every family module follows the convention `index.md` documents, so a single pointer there reaches the reader of any scenario. Editing all twenty modules would be a large diff likely to collide with other in-flight documentation branches, for no extra clarity.

### D-5 — SSRF-001 is the worked cross-service example

**Decision.** Both the sequence diagram and the walkthrough's end-to-end drive use SSRF-001 (`testWebhook`), with SSRF-003 named as a second instance of the same shape.

**Why.** SSRF is the clearest case where one client call to the gateway reaches a *different* downstream service: the client calls the gateway, the gateway relays to `notifications`, and `notifications` then makes a request from inside the lab to a sibling service's internal endpoint — the exploit literally traverses the cross-service path. Its counterpart (the outbound guard) breaks the same path at a visible point, which the diagram and the walkthrough can both show. Its reproduction is already run and dated in `ssrf.md`.

### D-6 — Commands are run on a moved port set, the lab stopped cleanly

**Decision.** Where the walkthrough shows live command output, the lab is started on a non-default port set (the `*_PORT` variables), the commands run against it, the output pasted as returned, and the lab stopped; output reused from already-run evidence is cited to its source and run date instead.

**Why.** AGENTS.md invariant 9 and the repo rule forbid documenting an un-run command. Moving the lab off the default ports keeps it clear of the other worktrees' builders (AGENTS.md "Repository commands"). The whole-lab `test:e2e`/`test:api` wrappers and their machine-wide stop check are avoided while other builders may run database tests; Newman is run directly against the manually started lab instead.

---

## 5. Agent implementation rules

### Team integration

Commit and push only to `phase-6b-user-docs`. Never commit to `main`. Integration is through human PR review.

### Command working directory

All commands from the worktree root `/Users/michael/Dev/zazzcode/vuln-nestjs/.claude/worktrees/keen-meninsky-9f482c`. Do not `cd` into the main checkout or another worktree.

### Commit and push

The specification is the first commit, pushed, and the pull request opened as a draft against `main` before the documents are written. The documents follow in coherent commits. Nothing red is pushed; the pre-push hook runs `pnpm lint`, `pnpm format:check` and `pnpm test` — no documentation change should move them, but the hook is not bypassed.

### Scope verification

`git diff main --name-only` lists exactly the files in §3.

### Autonomy boundaries

Hard constraints: the scope in §3, the invariants in §2, the acceptance criteria in §6, the halt conditions below. Adaptive: diagram layout, prose wording, section order, which already-run output to cite versus run afresh.

### Halt conditions

Stop and surface to the Deliverable Owner if: a diagram or walkthrough step would require changing code or a collection to be truthful; a command cannot be run and has no already-run source to cite; the diff shows a file outside §3; a reproduction's result no longer matches what `ssrf.md` records (that is a code or catalogue change, not a docs matter).

---

## 6. Acceptance criteria

- **AC1 — Topology diagram.** `docs/architecture.md` contains a Mermaid diagram showing the client, the gateway as the only public listener, the two HTTP/1.1 relays (3201/3202) in front of `accounts` and `trading`, `notifications` direct on 3103, and each service's store. The protocol of each hop (HTTP/1.1 vs HTTP/2) is legible. Verified by: reading the rendered diagram; the ports and protocols match the "Services"/"How they talk" tables.
- **AC2 — Cross-service sequence diagram.** `docs/vulnerabilities/attack-paths.md` contains at least one Mermaid `sequenceDiagram` tracing SSRF-001 from the client → gateway → `notifications` → a sibling service's internal endpoint and the answer's body back to the caller, and shows where the protected counterpart refuses the same URL. The source path, operation and counterpart match `catalog/catalog.json` and `ssrf.md`. Verified by: reading the diagram against `ssrf.md#ssrf-001`.
- **AC3 — Postman walkthrough.** `docs/demonstrating-with-postman.md` takes a reader from `pnpm start` (with the relay ports) through importing the environment and collections, running them under Newman, to driving SSRF-001 beside its counterpart, using only loopback, fake tokens and the harmless markers. Every command shown was run during implementation or is cited to an already-run source. Verified by: the run log's Manual Evidence section; the doc contains no un-attributed output.
- **AC4 — Cross-links resolve.** `docs/README.md` and `docs/overview.md` link both new docs; `setup-and-testing.md` and `vulnerabilities/index.md` link the walkthrough; `vulnerabilities/index.md` lists `attack-paths.md`. Every backticked path and every relative link in the new and changed files resolves. Verified by: the path-resolution pass in §7.
- **AC5 — Invariants hold.** No flaw is fixed or shown as fixed; counterpart claims are scoped; only safety-rail values appear; names in any referenced code stay neutral. Verified by: review against §2.
- **AC6 — Size and format clean.** Every new or changed document is well under 400 lines, and any document of ~150 lines or more carries a table of contents. `pnpm format:check` and `pnpm scenario:check` exit 0; `git diff main --name-only` matches §3. Verified by: `wc -l`, the two commands, the diff.

---

## 7. Test strategy

This deliverable adds documentation; its "tests" are repository checks and a manual path pass. No automated test is added, because no code or catalogue entry changes — adding one would violate the test-value rule.

Repository checks (run from the worktree root, each exit code read):

- `pnpm format:check` — Prettier over the repository, including the new Markdown. Expect exit 0.
- `pnpm scenario:check` — the scenario ground truth still matches the catalogue (proves no registered file was touched). Expect exit 0.

Path-resolution pass (the `doc-check` fallback, there being no path-check script): for each new and changed doc, extract every backticked path and every relative Markdown link and confirm the target exists relative to the file. Record the command and its result in the run log.

Manual verification (recorded in the run log's Manual Evidence section):

- The lab started on a moved port set; `pnpm exec newman run` over each collection against it; SSRF-001 and its counterpart driven with `curl`; outputs pasted into the walkthrough as returned; the lab stopped and nothing left listening. Where output is cited instead of re-run, the source doc and its run date are named.

Existing coverage reused: `setup-and-testing.md` §6 and `ssrf.md` already hold run evidence for the start/stop, Newman and the SSRF reproduction; the walkthrough cites these rather than duplicating their proof.

---

## 8. Execution sequence

**Phase 1 — Spec and draft PR.**
1.1. Commit this specification on `phase-6b-user-docs`; push; open the draft PR to `main` (`pr-builder`). Add the specification row to `.zazz/specifications/README.md` in the same commit.

**Phase 2 — Run the evidence.**
2.1. Start the lab on a moved port set. Confirm the printed addresses and the relay ports.
2.2. Run Newman over the four collections against the moved lab; capture the summary.
2.3. Drive SSRF-001 and its counterpart with `curl`; capture the output and the marker in the response.
2.4. Stop the lab; confirm nothing is left listening. Record all of this in the run log.

**Phase 3 — Diagrams.**
3.1. Add the topology and federated-query Mermaid diagrams and a table of contents to `docs/architecture.md`; add the pointer to `attack-paths.md`.
3.2. Write `docs/vulnerabilities/attack-paths.md` with the cross-service narrative and the SSRF-001 sequence diagram; add its row to `vulnerabilities/index.md`.

**Phase 4 — Walkthrough.**
4.1. Write `docs/demonstrating-with-postman.md` from the captured evidence.
4.2. Add the pointers from `setup-and-testing.md` and `vulnerabilities/index.md`.

**Phase 5 — Cross-links and gate.**
5.1. Add the index rows and "where to go next" links in `docs/README.md` and `docs/overview.md`.
5.2. Run the path-resolution pass, `pnpm format:check`, `pnpm scenario:check`; check `wc -l` and the scope diff. Fix, re-run, commit, push. Mark the PR ready when the DoD is met.

---

## 9. Definition of done

- [ ] §1 required reading consumed.
- [ ] AC1–AC6 met, each with evidence cited in the run log or the PR body.
- [ ] `pnpm format:check` and `pnpm scenario:check` exit 0.
- [ ] Every new/changed doc well under 400 lines; TOC on any ≥150 lines.
- [ ] Path-resolution pass clean for every new/changed doc.
- [ ] `git diff main --name-only` lists exactly §3.
- [ ] No un-run, un-attributed command in the walkthrough.
- [ ] PR draft body links this specification and lists each AC's verification.

---

## 10. Open questions

- **OQ-1** — Resolved in D-3: the cross-service attack view is a new `attack-paths.md` under `docs/vulnerabilities/`, with the topology diagrams in `architecture.md`.
- **OQ-2** — Resolved in D-4: the walkthrough is linked once from `index.md`'s Postman-convention description, not from each family module.

---

## 11. Run log protocol

Shared run log: `.zazz/ephemeral/006-user-docs-run-log.md` in the worktree, untracked. Append-only. Required sections: OQ Resolutions, Phase Completions, Deviations, Manual Evidence Locations, Issues & Recoveries. The pull request is the durable record; the run log is not committed.

---

## 12. Implementation and review changes

- 2026-12-01 — **The review's two findings, closed by the Lead Agent.** The sequence diagrams and the walkthrough named the gateway's GraphQL route `/api/v1/graphql`; the gateway serves `/graphql`, and the pages say so now. The vulnerable path drew a sibling answering `200` with the marker `zazzles-lab-marker`; that body is the stand-in listener's, in the reproduction of `ssrf.md`. The path is now the one the whole-lab test sends — a real sibling's own `404`, read back — and §5 of the walkthrough shows it with both counterparts beside it, from a run of 2026-12-01 on the port set 4600 to 4612, the lab stopped cleanly (exit 0, no listener left). The scope gains `docs/vulnerabilities/ssrf.md`, where the wrong route was written first.
- 2026-12-01 — **One count corrected, found by the release's verification from a clean clone.** The walkthrough said `pnpm test:api` sends 19 requests, a figure cited from `setup-and-testing.md` that dated from the scaffolding. The four collections hold 152 requests (31 in the gateway's, 59 in `accounts`', 32 in `trading`'s, 30 in `notifications`'), and the runner asserts that every one of them is sent. The walkthrough says so now; the release pull request corrects the page the figure came from.

---

*End of specification. Implementation proceeds from this specification and the run log; no separate execution document is created.*
