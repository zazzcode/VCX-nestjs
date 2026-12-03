# Specifications

One deliverable specification per step of the build. A specification is the contract for one bounded piece of work: it is written before the work starts, approved before implementation begins, and kept current while the work is done.

## What a service's specification is built from

Each service has two documents, and they answer different questions.

| Document | Answers | Where |
| --- | --- | --- |
| The **service specification** | What does the service do? What is its API? Which weaknesses does it contain, and what are their protected counterparts? | [`.zazz/project/services/`](../project/services/README.md) |
| The **deliverable specification** | Who builds it, on which branch, in which order? What are the acceptance criteria, the tests and the evidence? When must the implementor stop and ask? | this directory |

A deliverable specification never restates the API. It cites its service specification and adds the execution contract around it.

## Workflow

1. **Branch.** `git checkout -b phase-<n>-<slug>` from the step's base branch.
2. **Draft.** With the `spec-builder` skill ([`.agents/skills/spec-builder/`](../../.agents/skills/spec-builder/SKILL.md)), copy `regular-specification-template.md` from that skill into this directory as `<nnn>-<slug>.md` and fill it in. Commit it as the first commit on the branch and open the pull request as a draft.
3. **Greenlight.** The Project Owner approves the specification in the pull request, or asks for changes. No implementation starts before that.
4. **Implementation.** Work on the same branch. When implementation changes the contract, update the affected section in place and add an entry to the change log at the end of the specification.
5. **Review.** When the definition of done is met and the evidence is in the pull request, mark it ready. The Project Owner reviews and merges.
6. **Durable documents.** The same pull request updates the [implementation plan](../project/implementation-plan.md), the [architecture](../architecture/README.md), the [scenario catalogue](../project/scenario-catalog.md) and [`docs/`](../../docs/README.md) for whatever the change made untrue.

Specifications are committed Markdown, reviewed with the same pull request as the code.

## Index

The steps are defined in the [implementation plan](../project/implementation-plan.md#1-who-does-what).

| Specification | Step | Branch | Status |
| --- | --- | --- | --- |
| — the plan and the service specifications are this change | 0 — Plan, architecture, service specifications | `phase-0-plan-and-architecture` | Merged on 2026-11-26 in [pull request 1](https://github.com/zazzcode/VCX-nestjs/pull/1) |
| [`001-foundation.md`](001-foundation/README.md) | 1 — Scaffolding | `phase-1-foundation` | Merged on 2026-11-27 in [pull request 2](https://github.com/zazzcode/VCX-nestjs/pull/2) |
| [`002a-accounts.md`](002a-accounts.md) | 2a — The `accounts` service | `phase-2a-accounts` | Merged on 2026-11-27 in [pull request 4](https://github.com/zazzcode/VCX-nestjs/pull/4) |
| [`002b-trading.md`](002b-trading.md) | 2b — The `trading` service | `phase-2b-trading` | Merged on 2026-11-27 in [pull request 3](https://github.com/zazzcode/VCX-nestjs/pull/3) |
| [`002c-notifications.md`](002c-notifications/README.md) | 2c — The `notifications` service | `phase-2c-notifications` | Merged on 2026-11-27 in [pull request 5](https://github.com/zazzcode/VCX-nestjs/pull/5) and on 2026-11-28 in [pull request 7](https://github.com/zazzcode/VCX-nestjs/pull/7) |
| [`002d-gateway.md`](002d-gateway.md) | 2d — The `gateway` service | `phase-2d-gateway` | Merged on 2026-11-28 in [pull request 6](https://github.com/zazzcode/VCX-nestjs/pull/6) |
| [`003-integration.md`](003-integration/README.md) | 3 — Integration | `phase-3-integration` | Merged on 2026-11-28 in [pull request 8](https://github.com/zazzcode/VCX-nestjs/pull/8); every scenario attacked through the gateway in [pull request 16](https://github.com/zazzcode/VCX-nestjs/pull/16), and the end-to-end file of each in the catalogue in [pull request 17](https://github.com/zazzcode/VCX-nestjs/pull/17), both on 2026-11-29 |
| [`003a-vulnerability-docs.md`](003a-vulnerability-docs.md) | The documentation pass over `docs/vulnerabilities/`, beside Step 3 | `phase-3a-vulnerability-docs` | Merged on 2026-11-28 in [pull request 9](https://github.com/zazzcode/VCX-nestjs/pull/9) |
| [`003b-cleanup.md`](003b-cleanup.md) | The cleanup after Step 2: dependencies nothing imports, the contracts' counts, SC10's lint rule | `phase-2-cleanup` | Merged on 2026-11-28 in [pull request 10](https://github.com/zazzcode/VCX-nestjs/pull/10) |
| [`003c-package-scope.md`](003c-package-scope.md) | The package scope: the ten workspace packages are `@vcx/*`, the lab's own name | `phase-3c-package-scope` | Merged on 2026-11-29 in [pull request 11](https://github.com/zazzcode/VCX-nestjs/pull/11) |
| [`003d-documents-size.md`](003d-documents-size.md) | 3d — Documents under 400 lines: a folder with an index for the seven long ones, a table of contents for every other long document | `phase-3d-documents-size` | Merged on 2026-11-29 in [pull request 12](https://github.com/zazzcode/VCX-nestjs/pull/12) |
| [`003e-code-file-size.md`](003e-code-file-size.md) | The code files under 400 lines: the long files split by what they hold, and the check which keeps it so | `phase-3e-code-file-size`, then `phase-3e-code-file-size-build` | Its specification merged on 2026-11-29 in [pull request 13](https://github.com/zazzcode/VCX-nestjs/pull/13); its build on 2026-12-01 in [pull request 15](https://github.com/zazzcode/VCX-nestjs/pull/15) |
| — the dependency pins have no specification of their own: the eight were installed with the services that reach them, in Step 2, the audit snapshot regenerated with each, and the reachability statements written in the documentation pass ([`005-release.md`](005-release.md), D-5) | 4 — The dependency pins | none | Delivered in [pull requests 3](https://github.com/zazzcode/VCX-nestjs/pull/3) to [7](https://github.com/zazzcode/VCX-nestjs/pull/7) and in [9](https://github.com/zazzcode/VCX-nestjs/pull/9) |
| [`005-release.md`](005-release.md) | 5 — Verification and release | `phase-5-release-verify` | Its specification and `pnpm coverage:check` merged on 2026-11-29 in [pull request 14](https://github.com/zazzcode/VCX-nestjs/pull/14); its verification from a clean clone, and the documentation it printed, are in [pull request 20](https://github.com/zazzcode/VCX-nestjs/pull/20) |
| [`006-user-docs.md`](006-user-docs.md) | The user-facing diagrams and the consolidated Postman walkthrough, beside the documentation pass | `phase-6b-user-docs` | Merged on 2026-12-01 in [pull request 19](https://github.com/zazzcode/VCX-nestjs/pull/19) |
| — none: the lead's own commits | The project overview and the per-service pages, derived from the catalogue | `phase-6-service-docs` | Merged on 2026-11-29 in [pull request 18](https://github.com/zazzcode/VCX-nestjs/pull/18) |
| — none: the lead's own commits | The three lint warnings that #15's build left, found by the release's verification | `phase-3h-lint-warnings` | Merged on 2026-12-01 in [pull request 21](https://github.com/zazzcode/VCX-nestjs/pull/21) |
| — none: the lead's own commits | The repository's name, `VCX-nestjs` since 2026-12-03, in every document and in what is named after it; and no document referring to another lab | `phase-6c-repo-name` | Opened as a draft on 2026-12-03: [pull request 22](https://github.com/zazzcode/VCX-nestjs/pull/22) |

The specifications up to `003b-cleanup.md` name the workspace packages as they were until [pull request 11](https://github.com/zazzcode/VCX-nestjs/pull/11): `@zazzles/exchange-*`, since `@vcx/*`.

The repository was named `vuln-nestjs` until 2026-12-03, when it became `VCX-nestjs` in [pull request 22](https://github.com/zazzcode/VCX-nestjs/pull/22). Every document follows the new name, the completed specifications included. One line keeps the old one on purpose: the list of what [`003c-package-scope.md`](003c-package-scope.md) left alone names the repository as it was called then.

## What every deliverable specification cites

| It decides | From |
| --- | --- |
| What the step delivers and how it is checked | [requirements.md](../project/requirements.md), by requirement ID |
| Which weaknesses it adds, and their counterparts | the [service specification](../project/services/README.md), by scenario ID, and the [catalogue](../project/scenario-catalog.md) |
| How the pieces talk, where the data lives | [architecture/](../architecture/README.md), by section |
| The invariants no step may break | [AGENTS.md](../../AGENTS.md) and [security-model.md](../architecture/security-model.md#3-safety-rails) |

## Rules for this repository

- One deliverable, one specification, one branch, one pull request.
- Acceptance criteria are testable from their own text. Each names the behaviour, the boundary, the expected result and how it is verified.
- A specification may not add code that only matters for an application that stays up ([ADR-004](../architecture/decisions/ADR-004-ephemeral-stores.md)).
- A specification may not let a service call another service ([ADR-010](../architecture/decisions/ADR-010-services-never-call-each-other.md)).
- A sub-agent's specification limits its writes to its own service directory. Everything shared belongs to the lead agent.
- A weakness is not done until its exploit test, its counterpart tests, its Newman request, its documentation and its catalogue entry are in the same commit.
- Commands are written into documentation only after they have been run.
- When the `spec-builder` skill asks for a standards index under `.zazz/standards/`, this repository has none. The rules above and `AGENTS.md` stand in for it.
