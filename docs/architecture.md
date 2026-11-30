# Architecture

How VCX (Vulnerable Crypto Exchange) is put together, and why. The design records with their options and consequences are in [`.zazz/architecture/`](../.zazz/architecture/README.md); this page is the summary for readers of the lab.

## Contents

- [It is a sample that is started, seeded and stopped](#it-is-a-sample-that-is-started-seeded-and-stopped)
- [Services](#services)
- [How they talk](#how-they-talk)
  - [The shape of it](#the-shape-of-it)
  - [A federated query, step by step](#a-federated-query-step-by-step)
- [The important flows](#the-important-flows)
- [Deliberate weaknesses in the design itself](#deliberate-weaknesses-in-the-design-itself)
- [Further reading](#further-reading)

## It is a sample that is started, seeded and stopped

The application is not a running service. It is started, preloaded with fake data, exercised by a test, a scanner or a person, and shut down.

| Step | What happens |
| --- | --- |
| Start | One command starts the three backend services. Each starts its own database, loads fake data, and listens on loopback. Then the gateway starts and composes the GraphQL schema |
| Exercise | Requests go to the gateway. `POST /api/v1/lab/reset` loads the fake data again at any time |
| Stop | All four processes stop, the databases stop, and their data is gone |

Most of the design follows from that:

- **Nothing persists.** The databases are in memory or temporary. There are no migrations and no backups.
- **Anything may be broken.** The exploits are destructive by nature. A reset undoes what they did.
- **Every run is the same.** Identical fake data at every start, so an expected finding stays expected.
- **Nothing to install.** The services start their own database engines. Two binaries are downloaded once and cached.
- **No operational plumbing.** No retries, reconciliation, caches, message brokers, metrics or tracing. They matter only for an application that stays up.

What it still does: bind to loopback only, stop cleanly, and write its functional baseline safely, because every protected counterpart has to be a real pattern.

## Services

| Service | Adapter | Owns | Store | Listener |
| --- | --- | --- | --- | --- |
| `gateway` | Fastify | The federated GraphQL schema, REST pass-through, status pages. The only public listener | none | `127.0.0.1:3000`, HTTP/1.1 |
| `accounts` | Fastify | Users, sign-in, sessions, profile, documents | MongoDB, in memory | `127.0.0.1:3101`, HTTP/2 |
| `trading` | Fastify | Markets, prices, wallets, deposits, orders, trades, reports | MySQL, in memory | `127.0.0.1:3102`, HTTP/2 |
| `notifications` | Express | Price alerts, webhook deliveries, announcements | SQLite, in memory | `127.0.0.1:3103`, HTTP/1.1 |

Three processes use the Fastify adapter and one uses the Express adapter, so that a scanner is tested against both. Each service is the only user of its store. `accounts` reaches MongoDB through the native driver, with plain JSON documents; `trading` and `notifications` reach their stores through TypeORM ([ADR-011](../.zazz/architecture/decisions/ADR-011-native-mongodb-driver-for-accounts.md)).

## How they talk

| Path | Protocol | Carries |
| --- | --- | --- |
| Client → gateway | HTTP/1.1 | `POST /graphql`, REST under `/api/v1`, the OpenAPI document at `/docs` |
| Gateway → `accounts`, `trading` | HTTP/2 | Subgraph fetches and internal REST calls |
| Gateway → `notifications` | HTTP/1.1 | The same, to the Express service |
| `notifications` → webhook | HTTP/1.1 | Signed deliveries, to a URL the caller chose |

- **A star.** The gateway talks to every service. Services never call each other, so each can be built and tested alone.
- **The graph.** Each backend service is an Apollo Federation 2 subgraph, written code first. The gateway composes them at start. `User` is owned by `accounts`; `trading` adds `wallets` and `orders` to it, and `notifications` adds `alerts`.
- **The edge speaks HTTP/1.1** because curl, Postman, Newman and Burp negotiate HTTP/2 only over TLS, and the lab has no TLS.
- **The Express service speaks HTTP/1.1** because NestJS's Express adapter has no HTTP/2.
- **Identity is verified at every hop.** The gateway forwards the token; each service verifies it itself.

### The shape of it

A star. One client reaches one public listener, the gateway; the gateway reaches every backend service; the two HTTP/2 services also carry an HTTP/1.1 relay in front of them so that a tool without HTTP/2 can reach them directly. Each service owns one store. The solid double arrows are HTTP/2 in cleartext (h2c); the thin arrows are HTTP/1.1.

```mermaid
flowchart LR
  client["Client<br/>browser · curl · Postman · Burp"]

  subgraph edge["Public edge — HTTP/1.1, loopback"]
    gw["gateway<br/>127.0.0.1:3000"]
    ra["relay → accounts<br/>127.0.0.1:3201"]
    rt["relay → trading<br/>127.0.0.1:3202"]
  end

  subgraph backend["Backend services — loopback only"]
    acc["accounts<br/>127.0.0.1:3101 · h2c"]
    trd["trading<br/>127.0.0.1:3102 · h2c"]
    ntf["notifications<br/>127.0.0.1:3103 · HTTP/1.1"]
    mongo[("MongoDB<br/>in memory")]
    mysql[("MySQL<br/>in memory")]
    sqlite[("SQLite<br/>in memory")]
  end

  client -->|"GraphQL + REST"| gw
  client -.->|"HTTP/1.1"| ra
  client -.->|"HTTP/1.1"| rt
  client -->|"HTTP/1.1"| ntf

  gw ==>|"h2c"| acc
  gw ==>|"h2c"| trd
  gw -->|"HTTP/1.1"| ntf

  ra ==>|"h2c"| acc
  rt ==>|"h2c"| trd

  acc --- mongo
  trd --- mysql
  ntf --- sqlite
```

The services have no arrows between them: a flow that needs two of them is two calls made by the client. The relays decide nothing; they carry each request through unchanged ([setup-and-testing.md §4](setup-and-testing.md#4-why-there-are-relays)).

### A federated query, step by step

`me { wallets { asset balance } orders { user { displayName } } }` is one request to the gateway, answered by two subgraphs that never speak to each other. The gateway plans it and stitches the result.

```mermaid
sequenceDiagram
  actor C as Client
  participant G as gateway
  participant A as accounts
  participant T as trading
  C->>G: POST /graphql — me { wallets orders }
  G->>A: subgraph fetch (h2c) — the User
  G->>T: subgraph fetch (h2c) — wallets, orders
  A-->>G: User fields
  T-->>G: wallets, orders
  G-->>C: one composed result
```

## The important flows

1. **A federated query.** `me { wallets { asset balance } orders { user { displayName } } }` is planned by the gateway and answered by `accounts` and `trading` together. Neither service knows the other exists.
2. **Placing an order.** One service. `trading` checks the balance and writes the order, the trade and the ledger in one transaction.
3. **A price tick, then the alerts.** Two calls from the client: `tickPrices` on `trading`, then `evaluateAlerts(prices)` on `notifications`. A crossed alert is delivered to a webhook.
4. **Reset.** The gateway calls every service; each clears its store and loads the fake data again.

## Deliberate weaknesses in the design itself

Some properties of the lab's default configuration are weaknesses on purpose, because a local sample has no reason to avoid them:

- The gateway serves introspection, GraphiQL, the OpenAPI document and batched GraphQL requests, sets no depth limit, and returns stack traces in errors (scenarios GQL-001 to 004, CONFIG-003).
- A small group of gateway routes has weaker security settings than the rest: CORS that reflects any origin, and no security headers (CONFIG-001, CONFIG-002).
- The backend services listen on loopback ports, so a local caller can skip the gateway and call a subgraph's federation endpoints directly (GQL-007).

The star shape is also what an exploit travels along: one client call to the gateway can end as a request the lab makes to a *different* service it fronts. [vulnerabilities/attack-paths.md](vulnerabilities/attack-paths.md) traces one such path with a sequence diagram.

## Further reading

- [`.zazz/architecture/project.md`](../.zazz/architecture/project.md) — the full design, with diagrams
- [`.zazz/project/services/`](../.zazz/project/services/README.md) — the API of each service, with every designed weakness and its protected counterparts
- [`.zazz/architecture/data-architecture.md`](../.zazz/architecture/data-architecture.md) — why the stores are ephemeral, the entities, the fake data
- [`.zazz/architecture/decisions/`](../.zazz/architecture/decisions/README.md) — each decision with the options that were rejected
- [`vulnerabilities/index.md`](vulnerabilities/index.md) — what the lab will contain
- [`vulnerabilities/attack-paths.md`](vulnerabilities/attack-paths.md) — the cross-service attack path, with a sequence diagram
- [`demonstrating-with-postman.md`](demonstrating-with-postman.md) — start the lab and drive a vulnerable operation beside its counterpart
