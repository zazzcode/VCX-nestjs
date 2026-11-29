<a id="logic-001"></a>
# LOGIC-001 — `payout`: a negative amount credits the wallet

*Part of [`LOGIC` — business-logic flaws](README.md).*

<a id="logic-001-agent"></a>
## LOGIC-001 — agent reference

- **Source:** `apps/trading/src/wallets/payout.resolver.ts`
- **Operation:** GraphQL `payout(amount: Decimal!)`, a signed-in user.
- **Sink:** `@Args('amount', { type: () => DecimalScalar }) amount: string`: the amount is taken exactly as it came.
- **Flow:** `args.amount` → `balance = balance - amount`: a negative payout is a deposit.
- **Counterparts:** `apps/trading/src/wallets/withdraw.resolver.ts` (`withdraw`: the amount is checked before any balance changes), `apps/trading/src/internal/internal.controller.ts` (`POST /internal/wallets/withdraw`: the route's schema refuses an amount at or below zero).
- **Tests:** `apps/trading/test/scenarios/logic.int-spec.ts`.
- **Expected finding:** CWE-20, SAST, on `apps/trading/src/wallets/payout.resolver.ts`. A SAST tool must report an amount used in a balance change with no bound on its sign. A report on the protected counterparts for this CWE is a false positive.

<a id="logic-001-student"></a>
## LOGIC-001 — student guide

A payout subtracts: the wallet's balance goes down by the amount. An amount nobody bounds can be negative, and subtracting a negative number adds. Nothing in the operation says a payout is money leaving, so the arithmetic is all the caller needs.

The line (`apps/trading/src/wallets/payout.resolver.ts`):

```ts
// LOGIC-001 / CWE-20: the amount is taken exactly as it came; a negative payout is a deposit
@Args('amount', { type: () => DecimalScalar }) amount: string,
```

<a id="logic-001-exploit"></a>
## LOGIC-001 — exploit lab

Run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay on `127.0.0.1:4212`. `$A` is Alice's token. `log001.json` holds the variables `{"amount": "-500.00"}`.

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" -d @log001.json
# {"amount": "-500.00"}
{"data":{"payout":[...,{"asset":"USD","balance":"10500.00"},...]}}
```

Alice withdrew minus five hundred dollars and gained five hundred: 10000.00 became 10500.00.

<a id="logic-001-safe"></a>
## LOGIC-001 — vulnerable and protected

| | Operation | What it does with the same amount |
| --- | --- | --- |
| Vulnerable | `payout(amount)` | Subtracts it as it came: a negative amount is a deposit |
| Counterpart 1 | `withdraw(amount)` | Checks the amount before any balance changes: `BAD_USER_INPUT`, `The smallest withdrawal is 0.01 (@Min(0.01) on the amount)` |
| Counterpart 2 | `POST /internal/wallets/withdraw` | The route's schema refuses an amount at or below zero: HTTP `400`, `amount must be above zero` |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the `-500.00` that credits Alice's wallet through `payout` is refused by both, each naming the rule that refuses it, before any balance is read. The claim is not that an amount above zero is always a legitimate withdrawal; only that this negative one moves no money through them.

<a id="logic-001-tests"></a>
## LOGIC-001 — tests

`apps/trading/test/scenarios/logic.int-spec.ts`, describe `LOGIC-001 — payout accepts a negative amount`. One payload, the amount `-500.00`, sent to the vulnerable operation and to each protected counterpart:

- **The exploit:** the payout of minus five hundred credits the wallet.
- **Counterpart 1:** the GraphQL counterpart refuses it: below the minimum, `BAD_USER_INPUT`.
- **Counterpart 2:** the REST counterpart refuses it: 400, the amount must be above zero.

The collection `postman/trading/vuln-nestjs.trading.postman_collection.json` carries the request `LOGIC-001 payout of a negative amount credits the wallet`.
