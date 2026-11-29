# By service

The per-service view of the lab: each service's vulnerable operations grouped by family, and beside each the protected counterpart source(s) that keep the identical payload inert. This is the same scenario data as the [vulnerabilities index](../vulnerabilities/index.md), filtered to one service and derived from [`catalog/catalog.json`](../../catalog/catalog.json). Follow any ID to its full write-up under [`docs/vulnerabilities/`](../vulnerabilities/index.md).

| Service | Store | Scenarios | Doc |
| --- | --- | --- | --- |
| `accounts` | MongoDB | 33 | [accounts.md](accounts.md) |
| `trading` | MySQL | 21 | [trading.md](trading.md) |
| `notifications` | SQLite | 10 | [notifications.md](notifications.md) |
| `gateway` | none | 13 | [gateway.md](gateway.md) |

For the system as a whole — the lifecycle, how the services talk, the relays — see [architecture.md](../architecture.md) and the [project overview](../overview.md).
