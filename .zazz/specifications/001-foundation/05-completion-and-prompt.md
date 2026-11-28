# 001-foundation, part 5 — completion and prompt

*Sections 9, 10, 11 and 12 of the specification's [index](README.md).*

## 9. Definition Of Done

- [ ] All §1 required reading consumed; the `AGENTS.md` rules verified in place of a standards index.
- [ ] All §10 open questions resolved by their default or by the Project Owner, and logged.
- [ ] Scoped tests green: `pnpm test`, `pnpm test:int`, `pnpm test:e2e`, `pnpm test:api`.
- [ ] Manual verification complete: `pnpm start` interrupted; the two lint violations.
- [ ] `pnpm lint` and `pnpm format:check` exit 0.
- [ ] `pnpm scenario:check` and `pnpm audit:check` exit 0.
- [ ] Scope verification lists exactly the paths in §3.
- [ ] PR shape matches the approved review shape in §3.
- [ ] All AC1–AC19 verified, with evidence cited.
- [ ] The run log is up to date.
- [ ] Verifier sub-agent dispatched and returned all-pass.
- [ ] PR body links this specification and lists each AC's verification.

---

## 10. Open Questions

Resolved by default for this unattended session. Each is listed in the pull request for the Project Owner to overrule.

- **OQ-1 — The base branch.** The handoff asked whether pull request 1 would be merged first. **Resolved:** it was merged at 17:25 UTC on 2026-11-26. The base is `main`.
- **OQ-2 — Which service uses the Express adapter.** Never named by the Project Owner. **Default kept:** `notifications`.
- **OQ-3 — A decimal library.** The trading specification asks for one with an explicit rounding mode and names none. **Default:** `decimal.js` 10.6.0.
- **OQ-4 — Versions the plan does not list.** `@nestjs/swagger`, the `@fastify/*` plugins, `cookie-parser`, the type packages, `vite`, `oxlint`. **Default:** the latest release on 2026-11-26 inside every declared peer range, pinned exactly and recorded in the repository layout.
- **OQ-5 — Who merges.** The handoff says the lead agent merges each service. `AGENTS.md`, the implementation plan and the vendored `spec-builder` skill say the Project Owner merges. **Default:** the committed documents win. Nothing is merged by an agent. If Step 1 is not merged when Step 2 starts, its four branches are cut from `phase-1-foundation` and their pull requests target that branch.
- **OQ-6 — The three pins of Step 2.** The handoff wants them installed in Step 2, and also wants no sub-agent to change the lockfile. **Default:** they are installed on the branch of the service that needs them, as that branch's second commit, by an exact command the lead agent supplies. This branch stays clean.
- **OQ-7 — Where the catalogue schema lives and what it allows.** **Default:** `catalog/catalog.schema.json`, the fields of the catalogue document plus `hardenedValue`, which the five settings without a counterpart must carry.
- **OQ-8 — How `accounts` reaches MongoDB.** The plan asked the scaffolding to prove TypeORM against it. **Decided by the Project Owner on 2026-11-26:** the native driver, with no object-relational mapping in `accounts`. [D-15](02-decisions-and-rules.md#d-15--accounts-uses-the-native-mongodb-driver), [ADR-011](../../architecture/decisions/ADR-011-native-mongodb-driver-for-accounts.md).

---

## 11. Run Log Protocol

This specification uses the run log `.zazz/ephemeral/001-foundation-run-log.md`. It is under `.zazz/ephemeral/`, which Git ignores: it exists only on the machine that wrote it, and the pull request carries everything in it that matters.

The agent appends; it does not rewrite. Required sections: Standards Verification, OQ Resolutions, Phase Completions, Deviations, Manual Evidence Locations, QA Findings & Rework, Issues & Recoveries, Verifier Sub-Agent Report.

Session start protocol:

1. Read this specification end to end.
2. Read the run log in full. If it is missing, this machine is not the one that wrote it: rebuild the state from `git log main..phase-1-foundation` and the pull request.
3. Confirm the next phase from the most recent Phase Completion entry.
4. Begin.

---

## 12. Agent Implementation Prompt

Paste this into a fresh implementation session:

```text
You are starting fresh in the root checkout of the repository, on
branch phase-1-foundation. Your task is to implement Step 1 of vuln-nestjs, the scaffolding.

Specification: .zazz/specifications/001-foundation.md
Run log: .zazz/ephemeral/001-foundation-run-log.md (local only)
Execution tracking: local run log and the pull request only
Implementation coordination: Lead Agent working alone
Companion skills to load: none

Read AGENTS.md first: its invariants override everything else. Then read the specification
end to end, then the run log.

WHAT THIS REPOSITORY IS
A deliberately vulnerable NestJS application built to test vulnerability scanners. The
flaws are the product: never fix one. This step adds none. It is a sample that is started,
preloaded with fake data, exercised and stopped: nothing that matters only for an
application that stays up belongs in it.

NON-NEGOTIABLE RULES
1. Commit and push to phase-1-foundation only, at every checkpoint. Never merge.
2. Resolve an open question by its default, record it, and continue.
3. Every AC must have evidence. A command goes into the documentation only after it ran.
4. No telemetry package, no deployment package, no vulnerable pin, no vulnerable operation.
5. Every listener binds 127.0.0.1. Prove the clean stop.
6. Generated ground truth is never edited by hand.
7. Follow the halt conditions in §5 of the specification.

ORDER OF WORK
1. Read: AGENTS.md, the specification, the run log, the required reading of §1.
2. Execute §8, phases 0 to 6.
3. Run verification and complete §9.
4. Dispatch the verifier below.
5. Mark the pull request ready for review.

VERIFIER SUB-AGENT
After your own DoD checklist is green, dispatch a fresh sub-agent:

  "You are verifying Step 1 of vuln-nestjs in its root checkout, on
  branch phase-1-foundation. Read AGENTS.md and the specification at
  .zazz/specifications/001-foundation.md. For each acceptance criterion AC1 to AC19,
  independently verify it by running the cited test or command. Confirm with
  `git diff main --stat` that the change matches the scope in §3. Check each invariant of
  AGENTS.md against the diff. Do not modify any file. Return PASS or FAIL per criterion
  with the evidence you saw."

Only declare done after the verifier reports all-pass.
```

---
