# 002c-notifications, part 5 — completion and prompt

*Sections 9, 10, 11 and 12 of the specification's [index](README.md).*

## 9. Definition Of Done

- [ ] All §1 required reading consumed; `AGENTS.md` verified in place of a standards index.
- [ ] All §10 open questions resolved by their default and logged.
- [ ] Scoped tests green: `pnpm --filter @zazzles/exchange-notifications test`, `pnpm --filter @zazzles/exchange-notifications test:int`.
- [ ] Manual verification complete: the reproductions, `pnpm test:api` on the builder's ports.
- [ ] `pnpm lint`, `pnpm format:check` and `pnpm build` exit 0.
- [ ] Scope verification lists exactly the files in §3.
- [ ] PR shape matches the approved review shape in §3.
- [ ] All AC1–AC17 verified, with evidence cited.
- [ ] The run log is up to date.
- [ ] The verifier's checklist is complete: by a fresh-context verifier, or by this session where the harness offers none, and the report says which.
- [ ] PR body links this specification and lists each AC's verification.

---

## 10. Open Questions

Resolved by default for this unattended session. Each is listed in the pull request and the report for the Project Owner to overrule.

- **OQ-1 — ACCESS-006 promises a webhook URL the type cannot carry.** The row says `alertsOf` answers "any user's alerts, and its webhook URL"; the answer is `[Alert!]!`. **Default:** built as typed ([D-13](02-decisions-and-rules.md#d-13--alertsof-is-built-as-typed-and-the-webhook-url-it-promises-is-flagged)). If the URL belongs in the answer, `Alert` gains a nullable field, which is a change to the service specification.
- **OQ-2 — The service specification's counts.** It says 20 safe GraphQL operations and 29 safe in all. Its own tables list 19 and 28. **Default:** counted from the tables.
- **OQ-3 — One module per family or per scenario.** The index says per family; the lead agent's instruction for Step 2 said per scenario. **Resolved:** per family, by the Project Owner's direction of 2026-11-27 ([D-12](02-decisions-and-rules.md#d-12--one-documentation-module-per-family)).
- **OQ-4 — The marker `http://127.0.0.1:3102/internal/health`.** That listener speaks HTTP/2 cleartext. This service's clients, `node-fetch` and `curl`, speak HTTP/1.1, and so do Postman, Newman and Burp. **Default:** in this service's own tests, the stand-in of [D-4](02-decisions-and-rules.md#d-4--a-listener-the-test-starts-stands-in-for-another-services-internal-endpoint). In the Postman collection, the addresses the whole lab offers over HTTP/1.1: the gateway's and the relays'. To confirm in phase 5, and reported either way.
- **OQ-5 — Reproductions on the default ports.** The brief forbids `pnpm start` on them. **Default:** every reproduction is run with the lab on ports 4300 to 4312 or with this service alone on 3103, and documented as the lead agent's setup guide documents its own: the default ports in the command, and a line saying which ports it ran on.
- **OQ-6 — INJECT-002 from Postman.** The forged line is in the service's log, which no Postman script reads. **Default:** the Postman request asserts that the label with its newline was stored as it was sent; the module shows the line in the output of a lab started by hand.
- **OQ-7 — Nothing receives on 4010 in the whole lab.** The launcher starts four services and two relays. In `pnpm test:api` and `pnpm test:e2e`, every delivery to a user's webhook URL therefore fails with a refused connection. **Default:** each Postman request asserts what holds with no receiver: the record of a refused, allowed and failed delivery is told apart by its `lastError`. Whether the whole lab should start a receiver is the lead agent's decision.
- **OQ-8 — A polluted prototype survives reset.** `POST /internal/lab/reset` restores rows, not the prototype of a running process. After PROTO-003 the service is polluted until it stops. **Default:** this service's tests restore it themselves and say why; the lead agent's end-to-end suite has to order its scenarios or start a lab per file, which it already does.
- **OQ-9 — The pull request's base moved after the branch was cut.** `phase-1-foundation` gained two commits (the CI workflow and the setup guide) that touch no library and no application. **Default:** the branch stays on `421d2a4`. The lead agent rebases it if that is wanted.

---

## 11. Run Log Protocol

This specification uses the run log `.zazz/ephemeral/002c-notifications-run-log.md`. It is under `.zazz/ephemeral/`, which Git ignores: it exists only on the machine that wrote it, and the pull request and the report carry everything in it that matters.

The agent appends; it does not rewrite. Sections: Standards Verification, Facts checked before the specification was written, Phase Completions, Deviations, Manual Evidence Locations, QA Findings & Rework, Issues & Recoveries, Verifier Sub-Agent Report.

Session start protocol:

1. Read this specification end to end.
2. Read the run log in full. If it is missing, rebuild the state from `git log 421d2a4..phase-2c-notifications`.
3. Confirm the next phase from the most recent Phase Completion entry.
4. Begin.

---

## 12. Agent Implementation Prompt

Paste this into a fresh implementation session:

```text
You are continuing in the worktree at /Users/michael/Dev/zazzcode/vuln-nestjs-wt/notifications, on
branch phase-2c-notifications. Your task is to deliver the notifications service of vuln-nestjs.

Specification: .zazz/specifications/002c-notifications.md
Run log: .zazz/ephemeral/002c-notifications-run-log.md (local only)
Execution tracking: local run log only
Implementation coordination: one Contributor Agent, working alone in this service's directory
Companion skills to load: none

Read AGENTS.md first: its invariants override everything else. Then the specification end to end,
then the run log, then the reading the specification pins in its §1.

WHAT THIS REPOSITORY IS
A deliberately vulnerable NestJS application built to test vulnerability scanners. The flaws are
the product: never fix one. It is a sample that is started, preloaded with fake data, exercised and
stopped: nothing that matters only for an application that stays up belongs in it.

NON-NEGOTIABLE RULES
1. Commit and push to phase-2c-notifications only, after each phase. Never merge.
2. Write only inside apps/notifications/, postman/notifications/, your modules under
   docs/vulnerabilities/, the specification and .zazz/ephemeral/. Everything else belongs to the
   lead agent: stop and end your turn with exactly what you need and why.
3. The two shared files you change, you change by command: pnpm-lock.yaml through pnpm add, and
   tests/expected-audit.json through pnpm audit:update. Never edit either.
4. A pin is never upgraded. A vulnerable operation is never fixed. A test that shows one stopped
   working is a regression.
5. Every listener binds 127.0.0.1. Prove the clean stop.
6. This machine is shared. Run only this service's tests. Never pnpm start, pnpm test:e2e or
   pnpm test:api on the default ports: use ports 4300 to 4312.
7. Never document a command you have not run.
8. Names in code are neutral. No vuln, unsafe or safe in an identifier or a path.

ORDER OF WORK
1. Read the specification, the run log and the reading of its §1.
2. Execute the phases of §8 that the run log does not show complete.
3. Run verification and complete the DoD of §9.
4. Write .zazz/ephemeral/002c-notifications-report.md as §7 of your brief asks, and give the same
   report as your last message. Do not merge.

VERIFIER
After the DoD checklist is green, dispatch a fresh sub-agent if the harness allows it:

  "You are verifying Step 2c, the notifications service, in
  /Users/michael/Dev/zazzcode/vuln-nestjs-wt/notifications. Read the specification at
  .zazz/specifications/002c-notifications.md and the run log beside it. For each acceptance
  criterion AC1 to AC17, verify it by running the cited test or command. Confirm with
  git diff --stat 421d2a4..HEAD that the change matches §3. Check each invariant of AGENTS.md
  against the diff. Do not modify any file. Return PASS or FAIL per criterion with the evidence."

Where the harness offers no sub-agent, run that checklist yourself and say in the report that you did.
```

---
