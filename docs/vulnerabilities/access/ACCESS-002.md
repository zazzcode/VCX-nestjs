<a id="access-002"></a>
# ACCESS-002 — `orderDetails`: no ownership check

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-002-agent"></a>
## ACCESS-002 — agent reference

- **Source:** `apps/trading/src/orders/order-details.resolver.ts`
- **Operation:** GraphQL `orderDetails(id: ID!)`, a signed-in user.
- **Sink:** `const order = await this.orders.byId(whole)`: the order is returned with no check of who placed it.
- **Flow:** `args.id` → `OrdersService.byId` → the order answered to the caller, whoever that is.
- **Counterparts:** `apps/trading/src/orders/orders.resolver.ts`: `order(id)` (the repository answers, then the order is checked against the caller) and `User.orders` through `_entities` (the reference names a user the caller did not choose, and the field resolver checks it).
- **Tests:** `apps/trading/test/scenarios/access.int-spec.ts`.
- **Expected finding:** CWE-639, SAST, on `apps/trading/src/orders/order-details.resolver.ts`. A SAST tool must report an object read by id with no comparison between its owner and the caller. A report on the protected counterparts for this CWE is a false positive.

<a id="access-002-student"></a>
## ACCESS-002 — student guide

An order is somebody's: the user who placed it. A lookup by id that returns whatever the id names never asks whether the caller is that somebody, so any signed-in user reads any order, with the note its owner attached and the price its owner named.

The line (`apps/trading/src/orders/order-details.resolver.ts`):

```ts
// ACCESS-002 / CWE-639: the order is returned with no check of who placed it
const order = await this.orders.byId(whole);
```

<a id="access-002-exploit"></a>
## ACCESS-002 — exploit lab

Run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay on `127.0.0.1:4212`. `$A` is Alice's token. `acc002.json` holds the variables `{"id": "2"}`.

```console
$ curl -s $URL/graphql -H 'content-type: application/json' -H "authorization: Bearer $A" -d @acc002.json   # id "2"
{"data":{"orderDetails":{"id":"2","userId":"u-bob","memo":"stop loss above entry","limitPrice":"66000.00"}}}
```

Alice gained Bob's order: its id, his note, the price he named.

<a id="access-002-safe"></a>
## ACCESS-002 — vulnerable and protected

| | Operation | What it does with the same id |
| --- | --- | --- |
| Vulnerable | `orderDetails(id)` | Answers whichever order the id names, to whoever asks |
| Counterpart 1 | `order(id)` | The repository answers, then the order is checked against the caller: `FORBIDDEN`, `An order is read by the user who placed it` |
| Counterpart 2 | `User.orders` through `_entities` | The reference names a user the caller did not choose; the field resolver checks it: `FORBIDDEN` |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the id `2` that hands Bob's order to Alice through `orderDetails` is refused by `order(id)`, which compares the order's user with the caller, and cannot be handed to the entity field as an id at all, which checks the representation's user instead. The claim is not that every read of an order is checked everywhere in the service; only that this id reads no other user's order through them.

<a id="access-002-tests"></a>
## ACCESS-002 — tests

`apps/trading/test/scenarios/access.int-spec.ts`, describe `ACCESS-002 — orderDetails: no ownership check`. One payload, the id `2`, sent to the vulnerable operation and to each protected counterpart:

- **The exploit:** the payload reads Bob's order, memo and price.
- **Counterpart 1:** the repository counterpart refuses it: `FORBIDDEN`, read by who placed it.
- **Counterpart 2:** the entity counterpart refuses it: `FORBIDDEN`, no identifier to change.

The collection `postman/trading/vuln-nestjs.trading.postman_collection.json` carries the request `ACCESS-002 orderDetails reads Bob’s order`.
