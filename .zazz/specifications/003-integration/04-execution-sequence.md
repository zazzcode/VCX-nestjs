# 003-integration, part 4 — execution sequence

*Section 8 of the specification's [index](README.md).*

## 8. TDD entry point and execution sequence

### TDD entry point

The first failing test, in `apps/trading/test/federation-queries.int-spec.ts`:

```ts
test('GQL-007, the counterpart: _service and _entities answer 403 to a call with no credential', async () => {
  const refused = await graphqlOn(port, '{ _service { sdl } }');
  expect(refused.status).toBe(403);
  expect(refused.body.errors?.[0]?.extensions?.code).toBe('FORBIDDEN');
  expect(refused.body.data).toBeUndefined();
});
```

It fails before the plugin is registered (the service answers 200), and passes after.

### Prescriptive execution sequence

**Phase 1: The catalogue (AC1).** Register the gateway's thirteen entries as the builder wrote them: `node .zazz/ephemeral/s9-append-catalogue.mjs <worktree> <entries> --write`, `pnpm exec prettier --write catalog/catalog.json`, `pnpm scenario:update`, `pnpm scenario:check` (77 of 85). Commit the three files together. Push; open the draft pull request.

**Phase 2: GQL-007's subgraph half (AC2, AC3, AC4, AC11).**
2.1. `sameSecret` exported from `libs/internal-auth`; the guard imports it. `pnpm --filter @zazzles/exchange-internal-auth test`.
2.2. Trading: the plugin and its registration; the five tests, each failing first; the regression check of AC11, recorded.
2.3. Trading's existing tests that call `_entities` present the service token on those calls: `app.int-spec.ts`, `safe.int-spec.ts`, `scenarios/access.int-spec.ts`, `scenarios/graph.int-spec.ts`. `pnpm --filter @zazzles/exchange-trading test:int`: 120 tests.
2.4. Accounts: the marker comment, and nothing else. Its `test:int` unchanged: 146 tests. Notifications: nothing.
2.5. `tests/e2e/scenarios-graphql.e2e-spec.ts`: GQL-007 against the lab (AC2, AC3, AC4). `pnpm build && pnpm test:e2e tests/e2e/scenarios-graphql.e2e-spec.ts`.
2.6. The catalogue entry of GQL-007: `source` accounts' module, `safeControl` the gateway's data source, `safeControls` trading's module, `test` the end-to-end file, the hardened value as built; `pnpm scenario:update` in the same commit.

**Phase 3: The request check (AC8).** In `scripts/check-scenarios.mjs`: the function, its unit test, the summary line. `pnpm scenario:check`: 77 of 85, 77 with a request.

**Phase 4: Section GQL-007 of `gql.md` (AC10).** A lab on the port set 4400, 4401 to 4403, 4411, 4412; each command as the section shows it, run; the outputs as printed.

**Phase 5: The end-to-end suite (AC5, AC6, AC7).** One Contributor Agent, one scenario, one commit, one push: `scenarios-graphql` completed (GQL-001 to GQL-004), `scenarios-config`, `scenarios-edge`, `scenarios-ssrf`.

**Phase 6: The gate and the review.** Section 6's commands, each exit code read; two reviewers, one per axis; what they find closed with its proof; CI green on the tip; the body with `pr-builder`; the draft put to the Project Owner.

### Skeleton: `apps/trading/src/graphql/federation-queries.plugin.ts`

```ts
export function federationQueriesNeedTheToken(service: string, expectedToken: string): ApolloServerPlugin {
  return {
    async requestDidStart() {
      return {
        async didResolveOperation({ request, document }) {
          if (!asksForAFederationQuery(document)) return;
          const given = request.http?.headers.get(SERVICE_TOKEN_HEADER);
          if (given !== undefined && sameSecret(given, expectedToken)) return;
          throw new GraphQLError(`${service} answers its federation queries to the gateway only`, {
            extensions: { code: 'FORBIDDEN', http: { status: 403 } },
          });
        },
      };
    },
  };
}
```

### The flow of GQL-007, as built

```mermaid
sequenceDiagram
    participant C as A caller on the machine
    participant G as gateway
    participant A as accounts (the flaw)
    participant T as trading (the counterpart)
    C->>A: POST /graphql { _entities(...) } — no credential
    A-->>C: 200, any user by key
    C->>T: POST /graphql { _entities(...) } — no credential, or a session token
    T-->>C: 403 FORBIDDEN, no data
    C->>G: POST /graphql { orders { user { email } } }
    G->>T: orders, with x-internal-token
    T-->>G: the orders
    G->>A: _entities(User), with x-internal-token
    A-->>G: the user
    G-->>C: 200, the join
```

---
