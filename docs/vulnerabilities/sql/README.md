# `SQL` — SQL injection

Seven ways the same mistake appears in one service, `trading`: a template literal taken for a prepared statement. The beliefs are named, because each author was sure they had written a bound query:

| ID | What the author believed | The operation | CWE |
| --- | --- | --- | --- |
| SQL-001 | "Backticks bind." | `orderLookup(id: String!)` | CWE-89 |
| SQL-002 | "The query builder parameterizes." | `tradeHistory(input: TradeHistoryInput!)` | CWE-89 |
| SQL-003 | "It is only a search box." | `searchMarkets(q: String!)` | CWE-89 |
| SQL-004 | "A column name cannot be a parameter, so any name will do." | `tradesSorted(symbol, sortBy, sortDir)` | CWE-89 |
| SQL-005 | "A tag makes it safe." | `volumeFor(symbol: String!)` | CWE-89 |
| SQL-006 | "It calls `execute()`, so it is a prepared statement." | `feesPaid(symbol: String!)` | CWE-89 |
| SQL-007 | "A list cannot be bound." | `ordersByIds(ids: [ID!]!)` | CWE-89 |

Every reproduction below was run on 2026-11-27 against the service alone, on `127.0.0.1:4202`, through the HTTP/1.1 relay the lab opens on `127.0.0.1:4212` (`$URL`, `http://127.0.0.1:3202` on the defaults; why the lab opens one is in [setup-and-testing.md](../../setup-and-testing.md#4-why-there-are-relays)). `$A` is Alice's token, `$B` Bob's. The fake data is the seed: ten resting orders, fifteen trades. Each payload is a file beside the command, its content given where the command is. Each counterpart's claim is scoped: this pattern defeats this payload, sent as written to that operation. Nothing here says any operation is secure in general.

## Contents

| Scenario | What it is |
| --- | --- |
| [SQL-001](SQL-001.md) | `orderLookup`: an untagged template literal |
| [SQL-002](SQL-002.md) | `tradeHistory`: a `where` built by concatenation |
| [SQL-003](SQL-003.md) | `searchMarkets`: a `LIKE` pattern concatenated |
| [SQL-004](SQL-004.md) | `tradesSorted`: a caller-controlled sort column |
| [SQL-005](SQL-005.md) | `volumeFor`: a tag that escapes quotes and joins |
| [SQL-006](SQL-006.md) | `feesPaid`: `execute()` on an interpolated string |
| [SQL-007](SQL-007.md) | `ordersByIds`: an `IN (…)` list joined from the ids |
