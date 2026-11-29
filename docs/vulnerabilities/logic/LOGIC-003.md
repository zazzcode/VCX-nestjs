<a id="logic-003"></a>
# LOGIC-003 — `quickBuy`: the caller's price is the price

*Part of [`LOGIC` — business-logic flaws](README.md).*

<a id="logic-003-agent"></a>
## LOGIC-003 — agent reference

- **Source:** `apps/trading/src/orders/quick-buy.resolver.ts`
- **Operation:** GraphQL `quickBuy(symbol: String!, quantity: Decimal!, price: Decimal!)`, a signed-in user.
- **Sink:** `@Args('price', { type: () => DecimalScalar }) price: string`: the caller's price is the price.
- **Flow:** `args.price` → `costOf(quantity, price)` → the balance is charged the caller's own number.
- **Counterparts:** `apps/trading/src/orders/place-order.resolver.ts` (`placeOrder`: the input has no price field), `apps/trading/src/orders/buy-at-market.resolver.ts` (`buyAtMarket`: the price is computed on the server).
- **Tests:** `apps/trading/test/scenarios/logic.int-spec.ts`.
- **Expected finding:** CWE-840, SAST, on `apps/trading/src/orders/quick-buy.resolver.ts`. A SAST tool must report a charge computed from a price the caller supplies. A report on the protected counterparts for this CWE is a false positive.

<a id="logic-003-student"></a>
## LOGIC-003 — student guide

A market order buys at the market's price. `quickBuy` takes the price as an argument and charges what that argument says, so the cost of the order is the caller's arithmetic: a fraction of a coin at a fraction of a cent costs almost nothing, and what almost nothing rounds to is zero.

The line (`apps/trading/src/orders/quick-buy.resolver.ts`):

```ts
// LOGIC-003 / CWE-840: the caller's price is the price; a fraction of a coin at a fraction of a cent rounds to nothing
@Args('price', { type: () => DecimalScalar }) price: string,
```

<a id="logic-003-exploit"></a>
## LOGIC-003 — exploit lab

Run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay on `127.0.0.1:4212`. `$A` is Alice's token.

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" -d @log003.json
# {"symbol": "BTC-USD", "quantity": "0.00010000", "price": "0.01"}
{"data":{"quickBuy":{"status":"FILLED","limitPrice":"0.01","quantity":"0.00010000"}}}
```

A ten-thousandth of a bitcoin at a hundredth of a cent costs 0.0001 cents, which rounds to zero: the coin was bought for 0.00 dollars, and Alice's USD balance did not move.

**Counterpart 1 — `placeOrder(input: PlaceOrderInput!)`.** There is no price field to send: the schema refuses the payload with the same body, `"Field \"price\" is not defined by type \"PlaceOrderInput\""`, `BAD_USER_INPUT`.

**Counterpart 2 — `buyAtMarket(symbol, quantity)`.** The price is computed on the server: it is the reference price itself, and nothing is added to it. The same quantity costs 6.50:

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" -d @log003c2.json
{"data":{"buyAtMarket":{"status":"FILLED","limitPrice":"65000.00"}}}
$ # Alice's wallets afterwards:
[{'asset': 'BTC', 'balance': '0.00010000'}, ..., {'asset': 'USD', 'balance': '9993.50'}, ...]
```

<a id="logic-003-safe"></a>
## LOGIC-003 — vulnerable and protected

| | Operation | What it does with the same quantity |
| --- | --- | --- |
| Vulnerable | `quickBuy(symbol, quantity, price)` | Charges the price the caller named: a coin for 0.00 dollars |
| Counterpart 1 | `placeOrder(input)` | Has no price field: the schema refuses the argument before any code runs, `BAD_USER_INPUT` |
| Counterpart 2 | `buyAtMarket(symbol, quantity)` | Takes no price: the server's reference price is the price, and the same quantity costs 6.50 |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the price of `0.01` that buys a ten-thousandth of a bitcoin for nothing through `quickBuy` is not an argument of either counterpart, so the market's price decides. The claim is not that the reference price is fair or that a market order cannot lose money; only that this caller's price is not charged through them.

<a id="logic-003-tests"></a>
## LOGIC-003 — tests

`apps/trading/test/scenarios/logic.int-spec.ts`, describe `LOGIC-003 — quickBuy takes the caller's price`. One payload, sent to the vulnerable operation and to each protected counterpart:

- **The exploit:** a ten-thousandth of a bitcoin is bought for nothing.
- **Counterpart 1:** the placeOrder counterpart: no price field exists to send.
- **Counterpart 2:** the buyAtMarket counterpart charges the server's price: 6.50.

The collection `postman/trading/vuln-nestjs.trading.postman_collection.json` carries the request `LOGIC-003 quickBuy takes the caller’s price`.
