# 003-integration, part 5 — completion and prompt

*Sections 9, 10, 11 and 12 of the specification's [index](README.md).*

## 9. Definition of done

- [ ] All of section 1 read; the invariants and the repo-specific rules of `AGENTS.md` re-read.
- [ ] D-2 confirmed by the Project Owner, or changed by them, and the change recorded in section 13.
- [ ] `pnpm build`, `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e`, `pnpm test:api`, `pnpm scenario:check`, `pnpm audit:check`: each exit 0 on the tip.
- [ ] `pnpm scenario:check`: 77 of 85 registered, 77 of 77 with a request.
- [ ] The regression checks of AC11 are lines of the run log.
- [ ] Every command of section GQL-007 in `gql.md` was run, and its lines are in the run log.
- [ ] `git diff abead16..HEAD --name-only` lists only the paths of section 3.
- [ ] The PR is one, a draft, with this specification as its first commit.
- [ ] AC1 to AC12 verified, each with the test or command that verifies it.
- [ ] The run log is current, with the Contributor Agent's outcome and a "Where I stopped".
- [ ] Two reviewers reported, one per axis; each finding closed with its proof or answered.
- [ ] CI green on the tip.
- [ ] The body links this specification and lists each AC's verification.

---

## 10. Open questions

- **OQ-1 — Which subgraph keeps the flaw of GQL-007?** Taken by the Lead Agent as D-2, on the invariants, so that the work is not held; to be confirmed by the Project Owner in the pull request. If they choose another subgraph for the flaw, the plugin moves: one line of registration, one marker, the entry's `source`, and the tests name the service.
- **OQ-2 — The package scope `@zazzles/exchange-*` with the rename to VCX.** Open with the Project Owner since 2026-11-27. Not this specification's: no package name changes here.

---

## 11. Run log protocol

`.zazz/ephemeral/003-integration-run-log.md` in the worktree: append-only, never an earlier line rewritten. Each line carries the time from `date`, in the same command that appends. Sections: the lead's phases; "The end-to-end suite" (the Contributor Agent's, with its own "Where I stopped"); "The review"; "The gate". A session that resumes starts by appending a line with the time and what it is about to read.

---

## 12. Agent implementation prompt

For the Contributor Agent of the end-to-end suite (Phase 5):

```text
You are building the end-to-end tests of Step 3 for vuln-nestjs, a deliberately vulnerable NestJS lab. The flaws are the product.
Worktree: /Users/michael/Dev/zazzcode/vuln-nestjs-wt/integration — every command and file path is inside it.
Branch: phase-3-integration. Commit and push there only. Never merge, never touch another branch or worktree.
Specification: .zazz/specifications/003-integration.md. Read AGENTS.md, then its sections 1, 2, 3, 5, 6 and 7, then tests/e2e/lab.ts and tests/e2e/scenarios-graphql.e2e-spec.ts.
You write only: tests/e2e/scenarios-graphql.e2e-spec.ts (GQL-001 to GQL-004; GQL-007 is written), tests/e2e/scenarios-config.e2e-spec.ts, tests/e2e/scenarios-edge.e2e-spec.ts, tests/e2e/scenarios-ssrf.e2e-spec.ts, tests/e2e/scenarios.ts, and your run log under .zazz/ephemeral/.
The payloads are those of .zazz/specifications/002d-gateway.md, section 8, sent unchanged through the gateway to the real services; apps/gateway/test/scenarios/*.int-spec.ts show each against a stand-in.
You alone run the whole lab's suites while you work: pnpm build, then pnpm test:e2e <file> for one file at a time. Nothing else on the machine uses the lab's ports.
One scenario, one commit, one push. Before every push: pnpm lint (read its summary line: zero warnings), pnpm format:check, pnpm test, each exit code read. A commit message goes in a file: git commit -F.
Your run log is .zazz/ephemeral/003-e2e-run-log.md: append-only, a line at every event, its time from date in the same command.
Halt on: a file outside your scope; a test that cannot be made to pass; a lab that does not stop cleanly.
Before you stop, for any reason: commit and push everything, and append "Where I stopped".
Your final report starts with the sentence of your own instructions that begins "You are powered by the model", then counts the scenarios proven end to end, of 19, and lists what you did not run.
```

The Verifier Agent's prompt, sent by the Lead Agent after Phase 6's gate:

```text
You review branch phase-3-integration of vuln-nestjs at <tip> along the <Standards|Spec> axis of the pr-review skill, and change nothing.
Worktree: /Users/michael/Dev/zazzcode/vuln-nestjs-wt/integration. Read-only commands only; the lead starts nothing for you and you start nothing.
Read .agents/skills/pr-review/shared-rules.md and <axis>-axis.md first, as part of this brief; then AGENTS.md and .zazz/specifications/003-integration.md.
The scope of the step is git diff abead16..<tip> --name-only.
A vulnerable operation being exploitable is not a finding. Invariant 1 is: a test that proves a flaw stopped being exploitable.
Write your findings to .zazz/ephemeral/003-review-<axis>.md as you establish each, never rewriting an earlier line. Your last message repeats what the file holds and starts with the sentence of your own instructions that begins "You are powered by the model".
```

---
