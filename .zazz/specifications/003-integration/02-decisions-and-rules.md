# 003-integration, part 2 — decisions and rules

*Sections 4 and 5 of the specification's [index](README.md).*

## 4. Decisions

Each answers "why this over the obvious alternative?".

### D-1 — The branch starts from a local merge of #6 and #7

**Decision.** `phase-3-integration` is cut from `abead16`, the gateway's tip with the notifications tip merged into it, and pushed at once as a draft.

**Why.** Over waiting for the merges: the Project Owner asked for the work to go on, and every hour between the two merges and this branch is an hour added to the end. Over a local-only branch rebased later: a pushed branch has CI on every push, the pre-push hook on every push and nothing to lose to the usage limit, which stopped builders twice on 2026-11-27. The merge is clean (`git merge-tree --write-tree` exits 0) and the combined tree passed the whole gate on 2026-11-28, so the base is what `main` will be.

### D-2 — Accounts and notifications keep the flaw; trading is the counterpart

**Decision.** The specification of #6 (D-5, section 13) and the handoff say each real subgraph must require the token. Built as written, no subgraph would answer a direct `_entities` call any more: the flaw would exist only in the gateway's tests, against a stand-in. Accounts and notifications keep the weak setting — the federation queries are added to their schema outside the reach of the global guard, and answer any caller — and trading registers the plugin.

**Why.** Invariant 1 forbids removing a vulnerable operation; invariant 4 requires its counterpart in the lab. The gateway contract's row designs one: "a subgraph requires it", not "each subgraph", as every other scenario has one twin. Accounts stays weak because the contract's own example is its port: a direct `_entities` call to `127.0.0.1:3101` reads any user by key, where `user(id)` is an administrator's question. Measured on 2026-11-28 with no credential at all: accounts answers `_service` with its whole schema and `_entities` with `u-admin`'s record; notifications answers `_entities` with an announcement by key. Hardening accounts and leaving another weak was rejected: the gain the scenario is about is the user's record. Of the other two, trading is the one hardened. Its `_entities` already asks for a session token, so there the hardened setting changes the most — any signed-in user becomes the gateway alone — and its tests call `_entities` in four files, where those of notifications do in six. First drafted with both hardened; changed the same day on the evidence of the gate (section 13).

### D-3 — The counterpart is an Apollo Server plugin in the subgraph's GraphQL module

**Decision.** `federationQueriesNeedTheToken(service, token)`, registered under `plugins` in the module's options. Once the operation is parsed and validated, and before any resolver runs, it refuses with a `GraphQLError` an operation that selects `_entities` or `_service` anywhere — at the root, under an alias, through a fragment — unless the request presents the internal service token.

**Why.** Over a Nest guard on declared resolvers: the two queries are not Nest resolvers. `@nestjs/graphql` builds the subgraph schema with `buildSubgraphSchema`, which adds `_service` and `_entities` itself, and Nest's global guard runs only for the handlers Nest registered (measured: accounts' `user(id)` answers `UNAUTHENTICATED` to the same request that `_entities` answers with data). Over a hook on the HTTP route: it needs the body before Apollo has it, and on the Express service it would meet `JsonBodyMiddleware`, the scenario's own parser. The plugin is a setting of the module, as the gateway's four are (002d, D-4); it is the same on both adapters; and a weak setting is proven live only by breaking it, which this makes one line to do.

### D-4 — The refusal is HTTP 403, `FORBIDDEN`, in the shape the gateway's test already asserts

**Decision.** Status 403; body `{ "errors": [{ "message": "<service> answers its federation queries to the gateway only", "extensions": { "code": "FORBIDDEN" } }] }`; no `data`.

**Why.** The specification of #6, its stand-in and its test all say 403, and `docs/vulnerabilities/gql.md` shows it. Apollo Server 5.5.2 maps a `GraphQLError`'s `extensions.http.status` onto the response (`errorNormalize.js`), and gives 500 to a pre-execution error that carries none: so the status is set in the error and nowhere else. Over the guard's 401: the caller is not unidentified; it is identified as not the gateway.

### D-5 — Four end-to-end files, by family, each with its own lab

**Decision.** `scenarios-graphql`, `scenarios-config`, `scenarios-edge`, `scenarios-ssrf`, each under 600 lines, each calling `useLab()` once.

**Why.** Over one file: a failing family then fails alone, no file crosses the review's 600-line threshold, and a file that takes the lab apart (`scenarios-edge`: trading stopped) does not take the others down with it. The cost is three more starts, about nine seconds each.

### D-6 — Request forgery is proven against a real sibling

**Decision.** SSRF-001, SSRF-002 and SSRF-003 are sent, through the gateway, with a URL that names another service of the running lab (`/internal/*` on its relay or its own port). The exploit asserts the sibling's own answer came back; each counterpart asserts why the same URL was refused.

**Why.** The services' own tests use a stand-in listener on a spare port, by the rule that a service's tests start it alone. The contract's claim is stronger — "`http://127.0.0.1:3102/internal/…` is reached from inside the machine" — and only the whole lab can show it. The testing strategy names SSRF-001 with GQL-007 as the scenarios about calling something other than the gateway.

### D-7 — "A request per scenario" becomes ground truth

**Decision.** `pnpm scenario:check` also reports, and fails on, a registered scenario with no request named after it under `postman/`: the ID at the start of a request's name, in any collection.

**Why.** The testing strategy makes it a rule and nothing checked it. In `scripts/check-scenarios.mjs` rather than in a test under `tests/api/`: the catalogue is the list of scenario IDs, and the ground-truth job of CI already runs the check. Over a check in `tests/api/collections.spec.ts`: that file guards the shape of a collection, not its coverage of the catalogue.

### D-8 — The documentation pass is a sibling, and starts after GQL-007's documentation is committed here

**Decision.** `phase-3a-vulnerability-docs` is cut from this branch's commit that completes GQL-007, with its own specification and pull request. `docs/vulnerabilities/index.md` is its work.

**Why.** Over one pull request: the documentation pass rewrites twenty modules; read beside four test files and a plugin, neither is reviewed well. Cut after the GQL-007 commit: that commit rewrites the scenario's section of `gql.md` with commands that were run, and the pass then reviews it instead of writing it twice.

---

## 5. Agent implementation rules

### Team integration

Commit and push to `phase-3-integration` only. Never merge, never commit to another branch. All integration is the Project Owner's, through the pull request, after #7 and #6 are merged.

### Command working directory

Every command runs in the worktree: `cd /Users/michael/Dev/zazzcode/vuln-nestjs-wt/integration`. Paths in file tools are under it.

### Commit and push

- One slice, one commit, pushed the moment it is green. One scenario, one commit. A documentation module is a slice of its own.
- Before every push: `pnpm lint` with its summary line read (zero warnings is the baseline), `pnpm format:check`, `pnpm test`, and the tests that cover the change, each exit code read from where it was written. The pre-push hook runs the first three and refuses the push while one stands: fix it, never push past it.
- Fifteen minutes at most between pushes.
- A commit message is written to a file and given to `git commit -F`. Nothing is chained after a check in one command: the exit code is read, then the commit.
- Pushes less than about four minutes apart cancel each other's CI run. One push per slice makes that rare; a cancelled run is not red.

### The lab's ports

`pnpm test:e2e`, `pnpm test:api` and the root `pnpm test:int` take every port of the lab (3000, 3101 to 3103, 3201, 3202). While the Contributor Agent of the end-to-end suite works, it alone runs them and it alone runs `pnpm test:e2e` file by file; the Lead Agent runs nothing on those ports and no database test elsewhere on the machine. A service's own `test:int` uses that service's port: not while a whole-lab suite runs either. `pnpm build` before `pnpm test:api`: it does not build.

### Scope verification

The pull request's diff is `git diff origin/main...HEAD --name-only`, from the merge base. Until #6 and #7 are merged it lists their files as well. After they are merged it still lists one sibling's: their two tips are then both merge bases of this branch and of `main`, and Git picks one (measured on 2026-11-28 with throwaway commits: 52 files, where this step has 25). So, until `main` is merged into this branch, the scope of this step is `git diff abead16..HEAD --name-only`: only the paths of section 3. The Lead Agent merges `main` into the branch as soon as #7 and #6 are merged, before anything else happens on it; from then on the scope is `git diff origin/main...HEAD --name-only`, which is what the pull request shows.

### Run log

`.zazz/ephemeral/003-integration-run-log.md`, append-only. A line carries the time and what came of it, and the time comes from `date` in the same command that appends: `echo "$(date '+%Y-%m-%d %H:%M') — …" >> <run log>`. Lines for: a slice started, every check with its exit code, every commit with its hash and its push, every regression check (what was removed or set, the file run, how many tests failed, the name of the exploit test among them, the restore), and "Where I stopped" before the turn ends.

### Lead Agent / Contributor Agent coordination

All code happens in the one worktree, in order, so that no two agents edit one file.

| Task | Responsible agent | Allowed scope | Required evidence |
| --- | --- | --- | --- |
| This specification; the catalogue; GQL-007's subgraph half with its service tests and its end-to-end test; the request check; section GQL-007 of `gql.md` | Lead Agent | section 3 | Each exit code in the run log; the regression checks recorded |
| The rest of the end-to-end suite: GQL-001 to GQL-004, CONFIG-001 to CONFIG-004, REDIR-001, XSS-003, COOKIE-003, INFO-002, the gateway with trading gone, SSRF-001 to SSRF-003 | One Contributor Agent (`service-builder`), after the Lead Agent's tasks above are committed and pushed | `tests/e2e/scenarios-*.e2e-spec.ts` and `tests/e2e/scenarios.ts`; its run log under `.zazz/ephemeral/` | Each file green under `pnpm test:e2e`; one scenario, one commit, one push; a report that names what it did not run |
| The documentation pass | One documentation agent on GLM 5.4, in its own worktree on the sibling branch | `docs/vulnerabilities/**`, the `documentation` field of the twenty-one entries of trading | Its own specification |
| Independent review | Two `service-reviewer`s, one per axis of `pr-review` | Nothing written but their findings file | Findings with the file and the line behind each |

The Lead Agent runs the gate after each agent reports, repeats the most important proof before trusting it, and closes or answers what the reviewers find.

### Autonomy boundaries

Hard constraints: section 3, the review shape, section 2, the acceptance criteria of section 6, the halt conditions below. Adaptive guidance: helper names, the layout inside a test file, exact assertions beyond those section 6 names.

### Halt conditions

Stop and surface to the Project Owner if:

1. A change is needed outside section 3.
2. The same automated test fails three times in a row.
3. A test proves a flaw stopped being exploitable, or stays green with its flaw removed, and the cause is not in the test.
4. `pnpm lint`, `pnpm format:check`, `pnpm test`, `pnpm test:int`, `pnpm test:e2e` or `pnpm test:api` cannot be made to exit 0.
5. A lab does not stop cleanly: a service had to be killed, or an engine or a temporary directory remained.
6. A command for `gql.md` cannot be run as it would be written.
7. The Project Owner asks for changes to #6 or #7 that touch what this branch builds on: merge `main` into this branch first.

---
