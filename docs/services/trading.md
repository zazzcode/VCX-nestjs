# trading — vulnerabilities and their counterparts

*Store: MySQL. Markets, orders, wallets, trades and reports. Fastify adapter, HTTP/2 cleartext behind the HTTP/1.1 relay on port 3202.*

This is the per-service view of the `trading` service: every one of its **21** vulnerable operations, grouped by family, and beside each the protected counterpart(s) that receive the identical payload and keep it inert. The counterpart column names the catalogue's registered counterpart **source file(s)**; the per-scenario write-up gives the counterpart operation and *why* it holds. A setting cannot run two values at once, so its entry records a hardened value instead of a counterpart.

The source of truth is [`catalog/catalog.json`](../../catalog/catalog.json); this page is derived from it. For the flaw explained, reproduction and tests, follow each ID to its write-up. The cross-service table of all 77 scenarios is in the [vulnerabilities index](../vulnerabilities/index.md).

## Contents

- [ACCESS — Broken access control (object, function and property level; trusted headers)](#access) (5)
- [SQL — SQL injection](#sql) (7)
- [FS — Path traversal and unrestricted upload](#fs) (1)
- [LOGIC — Business logic (negative amounts, races, precision)](#logic) (5)
- [GQL — GraphQL configuration and schema](#gql) (1)
- [INJECT — Spreadsheet-formula and log injection](#inject) (1)
- [RES — Unrestricted resource consumption](#res) (1)

<a id="access"></a>

## ACCESS — Broken access control (object, function and property level; trusted headers)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [ACCESS-002](../vulnerabilities/access/ACCESS-002.md#access-002) | GraphQL | `orderDetails(id: ID!)` | Order details without an ownership check | `orders.resolver.ts` |
| [ACCESS-007](../vulnerabilities/access/ACCESS-007.md#access-007) | GraphQL | `setReferencePrice(symbol: String!, price: Decimal!)` | A user sets a reference price | `tick-prices.resolver.ts`, `internal.controller.ts` |
| [ACCESS-008](../vulnerabilities/access/ACCESS-008.md#access-008) | GraphQL | `walletOf(userId: ID!)` | Another user's wallet and ledger | `wallet.resolver.ts`, `wallets-by-user.resolver.ts`, `ledger.resolver.ts` |
| [ACCESS-009](../vulnerabilities/access/ACCESS-009.md#access-009) | GraphQL | `creditWallet(userId: ID!, amount: Decimal!)` | A user credits any wallet | `deposit.resolver.ts`, `internal.controller.ts` |
| [ACCESS-010](../vulnerabilities/access/ACCESS-010.md#access-010) | REST | `PATCH /internal/orders/:id` | Mass assignment through an order DTO | `update-order.resolver.ts`, `internal.controller.ts` |

<a id="sql"></a>

## SQL — SQL injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [SQL-001](../vulnerabilities/sql/SQL-001.md#sql-001) | GraphQL | `orderLookup(id: String!)` | An untagged template literal, written as if the backticks bound the value | `orders.resolver.ts`, `order-by-reference.resolver.ts` |
| [SQL-002](../vulnerabilities/sql/SQL-002.md#sql-002) | GraphQL | `tradeHistory(input: TradeHistoryInput!)` | Query builder where built by concatenation | `trades.resolver.ts`, `trades-named.resolver.ts` |
| [SQL-003](../vulnerabilities/sql/SQL-003.md#sql-003) | GraphQL | `searchMarkets(q: String!)` | LIKE pattern built from search text | `markets.resolver.ts`, `markets-by-assets.resolver.ts` |
| [SQL-004](../vulnerabilities/sql/SQL-004.md#sql-004) | GraphQL | `tradesSorted(symbol: String!, sortBy: String!, sortDir: String!)` | Caller-controlled sort column | `trades.resolver.ts`, `trades-named.resolver.ts` |
| [SQL-005](../vulnerabilities/sql/SQL-005.md#sql-005) | GraphQL | `volumeFor(symbol: String!)` | A tag that escapes quotes and joins, taken for one that parameterizes | `high-price.resolver.ts`, `markets.resolver.ts` |
| [SQL-006](../vulnerabilities/sql/SQL-006.md#sql-006) | GraphQL | `feesPaid(symbol: String!)` | execute() on a string built with a template literal: no placeholder, no parameter | `settlement-price.resolver.ts`, `order-by-reference.resolver.ts` |
| [SQL-007](../vulnerabilities/sql/SQL-007.md#sql-007) | GraphQL | `ordersByIds(ids: [ID!]!)` | An IN (...) list joined from the caller's ids | `orders-among.resolver.ts`, `order-by-reference.resolver.ts` |

<a id="fs"></a>

## FS — Path traversal and unrestricted upload

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [FS-004](../vulnerabilities/fs.md#fs-004) | REST | `GET /internal/reports/files/:name` | Path traversal in a report download | `reports.controller.ts` |

<a id="logic"></a>

## LOGIC — Business logic (negative amounts, races, precision)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [LOGIC-001](../vulnerabilities/logic/LOGIC-001.md#logic-001) | GraphQL | `payout(amount: Decimal!)` | A negative amount credits a wallet | `withdraw.resolver.ts`, `internal.controller.ts` |
| [LOGIC-002](../vulnerabilities/logic/LOGIC-002.md#logic-002) | GraphQL | `payout(amount: Decimal!)` | Withdrawal race: read, then write | `withdraw.resolver.ts`, `internal.controller.ts` |
| [LOGIC-003](../vulnerabilities/logic/LOGIC-003.md#logic-003) | GraphQL | `quickBuy(symbol: String!, quantity: Decimal!, price: Decimal!)` | A market order takes the caller's price | `place-order.resolver.ts`, `buy-at-market.resolver.ts` |
| [LOGIC-004](../vulnerabilities/logic/LOGIC-004.md#logic-004) | GraphQL | `convert(asset: Asset!, amount: Float!)` | Floating-point arithmetic on money | `convert-exact.resolver.ts`, `place-order.resolver.ts` |
| [LOGIC-005](../vulnerabilities/logic/LOGIC-005.md#logic-005) | GraphQL | `matchOrder(orderId: ID!)` | An order filled twice by concurrent calls | `tick-prices.resolver.ts`, `settle-order.resolver.ts` |

<a id="gql"></a>

## GQL — GraphQL configuration and schema

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [GQL-006](../vulnerabilities/gql/GQL-006.md#gql-006) | GraphQL | `giftOrder(toUserId: ID!, input: PlaceOrderInput!)` | An entity reference built from the caller's input | `place-order.resolver.ts`, `orders.resolver.ts` |

<a id="inject"></a>

## INJECT — Spreadsheet-formula and log injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [INJECT-001](../vulnerabilities/inject.md#inject-001) | REST | `GET /internal/reports/trades-raw.csv` | Spreadsheet formula in a CSV export | `reports.controller.ts` |

<a id="res"></a>

## RES — Unrestricted resource consumption

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [RES-002](../vulnerabilities/res.md#res-002) | GraphQL | `allTrades(symbol: String!, limit: Int!)` | No cap on limit | `trades.resolver.ts`, `trades-named.resolver.ts` |

---

*Every counterpart claim is scoped: the pattern defeats this flaw for the identical input, not "secure in general". A scanner report against a counterpart source, for the weakness it counters, is a false positive. See the [vulnerabilities index](../vulnerabilities/index.md#scoring-a-scanner).*
