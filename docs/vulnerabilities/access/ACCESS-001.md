<a id="access-001"></a>
# ACCESS-001 — another account by identifier, with no ownership check

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-001-agent"></a>
## ACCESS-001 — agent reference

- **Source:** `apps/accounts/src/legacy/users-preferences.resolver.ts`
- **Operation:** GraphQL `userPreferences(userId: ID!)`
- **Sink:** The named account answered to any caller, in `apps/accounts/src/legacy/users-preferences.resolver.ts`
- **Flow:** a user's token → any `userId` → that account's email and preferences
- **Counterparts:** `apps/accounts/src/auth/auth.resolver.ts` (`me`: the caller's own record, no argument to name another), `apps/accounts/src/users/users.resolver.ts` (`user(id)`: an administrator's operation)
- **Tests:** `apps/accounts/test/scenarios/crypto-access.int-spec.ts`
- **Expected finding:** CWE-639, SAST, on `apps/accounts/src/legacy/users-preferences.resolver.ts`. A report on the protected counterparts for this CWE is a false positive.

<a id="access-001-student"></a>
## ACCESS-001 — student guide

An identifier in the request is a claim about *what* to read, never *who* is reading. The legacy lookup never ties the two together, so Alice's token reads Bob's record by naming Bob.

<a id="access-001-exploit"></a>
## ACCESS-001 — exploit lab

```console
$ curl -s $RELAY/graphql -H 'content-type: application/json' -H "authorization: Bearer $ALICE" \
    --data-raw '{"query":"query ($u: ID!) { userPreferences(userId: $u) }","variables":{"u":"u-bob"}}'
{"data":{"userPreferences":{"email":"bob@vcx.exchange","preferences":{"theme":"dark","language":"en","currency":"USD","marketingEmails":"false"}}}}
```

Bob's email and preferences, on Alice's token. `me` answers the caller's own record and has no argument that could name Bob; `user(id: "u-bob")` on Alice's token is `FORBIDDEN` — the roles guard stops a user's token before the resolver runs.

<a id="access-001-safe"></a>
## ACCESS-001 — vulnerable and protected

| | Operation | Why |
| --- | --- | --- |
| Vulnerable | `userPreferences(userId)` | The identifier decides what is read; nothing checks whose it is |
| Counterpart 1 | `me` | The record is the caller's own; there is no way to ask for another account |
| Counterpart 2 | `user(id)` | An administrator's operation; a user's token is refused at the guard |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the `userId` of Bob that reads his record through `userPreferences` has no argument to travel through on `me`, which answers the caller's own record, and is refused by the roles guard before `user(id)` runs for a user's token. The claim is not that an administrator's `user(id)` is harmless; only that a user's token names no other account through them.

<a id="access-001-tests"></a>
## ACCESS-001 — tests

`apps/accounts/test/scenarios/crypto-access.int-spec.ts`, `ACCESS-001`: Alice's token reads Bob's email and preferences; `me` answers only Alice; `user(id)` refuses Alice's token.

The collection `postman/accounts/vuln-nestjs.accounts.postman_collection.json` carries the request `ACCESS-001: Alice reads Bob's preferences by id`.
