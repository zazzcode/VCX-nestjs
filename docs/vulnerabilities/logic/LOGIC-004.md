<a id="logic-004"></a>
# LOGIC-004 — `convert`: money in a float

*Part of [`LOGIC` — business-logic flaws](README.md).*

<a id="logic-004-agent"></a>
## LOGIC-004 — agent reference

- **Source:** `apps/trading/src/money/convert.resolver.ts`
- **Operation:** GraphQL `convert(asset: Asset!, amount: Float!)`, a signed-in user.
- **Sink:** `const minor = Math.floor(amount * 10 ** scaleOf(asset))`: binary floating point on money.
- **Flow:** `args.amount` (`Float`) → `Math.floor(amount * 10 ** scale)`: 8.2 dollars is 819.9999… cents as a float.
- **Counterparts:** `apps/trading/src/money/convert-exact.resolver.ts` (`convertExact`: a decimal library with the rounding mode named), `apps/trading/src/orders/place-order.resolver.ts` (`placeOrder`: money is a decimal string on the wire and integer minor units in the store).
- **Tests:** `apps/trading/test/scenarios/logic.int-spec.ts`.
- **Expected finding:** CWE-682, SAST, on `apps/trading/src/money/convert.resolver.ts`. A SAST tool must report money arithmetic in binary floating point. A report on the protected counterparts for this CWE is a false positive.

<a id="logic-004-student"></a>
## LOGIC-004 — student guide

A float cannot hold most decimal fractions exactly: 8.2 is 8.1999999999999993 in binary double precision, and multiplying it by a hundred gives 819.9999999999999. Flooring that to an integer of minor units drops a cent that was never missing. Whoever holds the difference, gains it: a conversion that loses a unit on every amount is a drain with no tap.

The line (`apps/trading/src/money/convert.resolver.ts`):

```ts
// LOGIC-004 / CWE-682: binary floating point on money: 8.2 dollars is 819.9999… cents when multiplied as a float
const minor = Math.floor(amount * 10 ** scaleOf(asset));
```

<a id="logic-004-exploit"></a>
## LOGIC-004 — exploit lab

Run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay on `127.0.0.1:4212`. `$A` is Alice's token.

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" \
    -d '{"query":"query($asset: Asset!, $amount: Float!) { convert(asset: $asset, amount: $amount) }",
         "variables":{"asset":"USD","amount":8.2}}'
{"data":{"convert":"8.19"}}
```

Eight dollars twenty became eight nineteen: a minor unit was lost to the binary representation of 8.2, and whoever holds the difference gained it.

**Counterpart 1 — `convertExact(asset, amount)`.** A decimal library with the rounding mode named (half up, at the asset's scale):

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" \
    -d '{"query":"mutation($asset: Asset!, $amount: Decimal!) { convertExact(asset: $asset, amount: $amount) }",
         "variables":{"asset":"USD","amount":"8.2"}}'
{"data":{"convertExact":"8.20"}}
```

**Counterpart 2 — `placeOrder`.** Money is a decimal string on the wire and integer minor units in the store; no float ever holds it. A quantity of `8.2` comes back `8.20000000` (820000000 minor units).

<a id="logic-004-safe"></a>
## LOGIC-004 — vulnerable and protected

| | Operation | What it does with the same amount |
| --- | --- | --- |
| Vulnerable | `convert(asset, amount)` | Multiplies a float and floors it: 8.2 becomes 8.19 |
| Counterpart 1 | `convertExact(asset, amount)` | Rounds with a decimal library, half up at the asset's scale: 8.2 becomes 8.20 |
| Counterpart 2 | `placeOrder(input)` | Carries the amount as a decimal string and integer minor units: `8.2` comes back `8.20000000` |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the `8.2` that loses a cent through `convert` arrives whole through both counterparts, because neither multiplies it as a float. The claim is not that integer minor units or a decimal library suit every money calculation; only that this amount loses no unit through them.

<a id="logic-004-tests"></a>
## LOGIC-004 — tests

`apps/trading/test/scenarios/logic.int-spec.ts`, describe `LOGIC-004 — convert does money in floating point`. One amount, `8.2`, sent to the vulnerable operation and to each protected counterpart:

- **The exploit:** eight dollars twenty becomes eight nineteen.
- **Counterpart 1:** the convertExact counterpart: a decimal library, half up, 8.20.
- **Counterpart 2:** the placeOrder counterpart carries 8.2 as integer minor units.

The collection `postman/trading/vuln-nestjs.trading.postman_collection.json` carries the request `LOGIC-004 convert loses a minor unit to the float`.
