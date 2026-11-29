<a id="access-009"></a>
# ACCESS-009 — `creditWallet`: a user credits a wallet

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-009-agent"></a>
## ACCESS-009 — agent reference

- **Source:** `apps/trading/src/wallets/credit-wallet.resolver.ts`
- **Operation:** GraphQL `creditWallet(userId: ID!, amount: Decimal!)`, a signed-in user.
- **Sink:** `@Args('userId', { type: () => ID }) userId: string`: the amount is checked, the role is not; a signed-in caller is enough.
- **Flow:** `args.userId`, `args.amount` → `WalletsService.adjust` → the named wallet is credited.
- **Counterparts:** `apps/trading/src/wallets/deposit.resolver.ts` (`deposit(userId, amount)`, `@Roles('ADMIN')`), `apps/trading/src/internal/internal.controller.ts` (`POST /internal/admin/deposits`: the roles guard).
- **Tests:** `apps/trading/test/scenarios/access.int-spec.ts`.
- **Expected finding:** CWE-862, SAST, on `apps/trading/src/wallets/credit-wallet.resolver.ts`. A SAST tool must report a state change reached with no role check. A report on the protected counterparts for this CWE is a false positive.

<a id="access-009-student"></a>
## ACCESS-009 — student guide

Crediting a wallet creates money. It is an administrator's operation, and `creditWallet` does the administrator's work, the amount validated and the wallet updated, for any signed-in caller who names a user. Validation of the amount is not authorization of the caller.

The line (`apps/trading/src/wallets/credit-wallet.resolver.ts`):

```ts
// ACCESS-009 / CWE-862: the amount is checked, the role is not; a signed-in caller is enough
@Args('userId', { type: () => ID }) userId: string,
```

<a id="access-009-exploit"></a>
## ACCESS-009 — exploit lab

Run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay on `127.0.0.1:4212`. `$A` is Alice's token.

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" -d @acc009.json
# {"userId": "u-alice", "amount": "500.00"}
{"data":{"creditWallet":[...,{"asset":"USD","balance":"10500.00"},...]}}
```

Alice credited herself five hundred dollars on her own token.

<a id="access-009-safe"></a>
## ACCESS-009 — vulnerable and protected

| | Operation | What it does with the same body, on a user's token |
| --- | --- | --- |
| Vulnerable | `creditWallet(userId, amount)` | Credits the named wallet: 500.00 on a user's token |
| Counterpart 1 | `deposit(userId, amount)` | `@Roles('ADMIN')`: the identical payload is refused, `FORBIDDEN`, `This operation needs one of the roles ADMIN` |
| Counterpart 2 | `POST /internal/admin/deposits` | The roles guard refuses the same body: HTTP `403` |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the body that credits five hundred dollars through `creditWallet` on Alice's token is refused by the roles guard before either counterpart runs. The claim is not that an administrator cannot credit a wallet, which is the operation's purpose; only that a user's token credits none through them.

<a id="access-009-tests"></a>
## ACCESS-009 — tests

`apps/trading/test/scenarios/access.int-spec.ts`, describe `ACCESS-009 — creditWallet: a user credits a wallet`. One payload, sent to the vulnerable operation and to each protected counterpart:

- **The exploit:** Alice credits herself five hundred dollars.
- **Counterpart 1:** the GraphQL counterpart refuses a user: `FORBIDDEN`, needs `ADMIN`.
- **Counterpart 2:** the REST counterpart refuses a user: 403, the roles guard.

The collection `postman/trading/vuln-nestjs.trading.postman_collection.json` carries the request `ACCESS-009 creditWallet credits the caller`.
