<a id="access-003"></a>
# ACCESS-003 — a user's token opens an administrator's account

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-003-agent"></a>
## ACCESS-003 — agent reference

- **Source:** `apps/accounts/src/legacy/account-creation.resolver.ts`
- **Operation:** GraphQL `createUserAccount(input: CreateUserInput!)`
- **Sink:** No role check before creating an account with the input's `role`, in `apps/accounts/src/legacy/account-creation.resolver.ts`
- **Flow:** a user's token → the input says `role: ADMIN` → an administrator's account exists
- **Counterparts:** `apps/accounts/src/users/users.resolver.ts` (`createUser` under `@Roles('ADMIN')`), `apps/accounts/src/admin/admin.controller.ts` (`POST /internal/admin/users`: roles guard and DTO)
- **Tests:** `apps/accounts/test/scenarios/crypto-access.int-spec.ts`
- **Expected finding:** CWE-862, SAST, on `apps/accounts/src/legacy/account-creation.resolver.ts`. A report on the protected counterparts for this CWE is a false positive.

<a id="access-003-student"></a>
## ACCESS-003 — student guide

Authentication is not authorization: the mutation checks that a token is present, never what the token's role is. The input carries the role of the account to create, and it is written.

<a id="access-003-exploit"></a>
## ACCESS-003 — exploit lab

```console
$ curl -s $RELAY/graphql -H 'content-type: application/json' -H "authorization: Bearer $BOB" \
    --data-raw '{"query":"mutation ($i: CreateUserInput!) { createUserAccount(input: $i) { id email role } }","variables":{"i":{"email":"zazzles-lab-marker@vcx.exchange","displayName":"Marker Account","password":"marker-lab-only","role":"ADMIN"}}}'
{"data":{"createUserAccount":{"id":"u-c231d48b…","email":"zazzles-lab-marker@vcx.exchange","role":"ADMIN"}}}
```

The same input on Bob's token to `createUser`: `FORBIDDEN`. To `POST /internal/admin/users`: 403, the roles guard answers before the DTO is seen.

<a id="access-003-safe"></a>
## ACCESS-003 — vulnerable and protected

| | Operation | Why |
| --- | --- | --- |
| Vulnerable | `createUserAccount(input)` | Any token is enough, and the input's `role` is written as given |
| Counterpart 1 | `createUser` | `@Roles('ADMIN')`; a user's token is refused for this input |
| Counterpart 2 | `POST /internal/admin/users` | The roles guard first, then a validated DTO |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the input whose `role: ADMIN` creates an administrator on Bob's token through `createUserAccount` is refused by the roles guard at `createUser` and at `POST /internal/admin/users`, before the input is looked at. The claim is not that an administrator cannot create another administrator; only that a user's token cannot through them.

<a id="access-003-tests"></a>
## ACCESS-003 — tests

`apps/accounts/test/scenarios/crypto-access.int-spec.ts`, `ACCESS-003`: the marker account is created `ADMIN` on Bob's token and the counts say so; both counterparts refuse the same input.

The collection `postman/accounts/vuln-nestjs.accounts.postman_collection.json` carries the request `ACCESS-003: Bob's token opens an administrator's account`.
