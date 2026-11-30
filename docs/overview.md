# Project overview

VCX — the **Vulnerable Crypto Exchange** — is a deliberately vulnerable NestJS application, shaped like a small cryptocurrency exchange. It exists to be scanned, exploited and studied. Its flaws are not accidents to be fixed; they are the product. This page is the orientation for anyone meeting the lab for the first time: what it is, why it is built this way, and how its pieces fit. For the mechanics of the design see [architecture.md](architecture.md); for the catalogue of weaknesses see the [vulnerabilities index](vulnerabilities/index.md); for the per-service breakdown see the [service docs](services/).

## Contents

- [What the lab is for](#what-the-lab-is-for)
- [The four services and their stores](#the-four-services-and-their-stores)
- [The gateway: federated GraphQL and a REST pass-through](#the-gateway-federated-graphql-and-a-rest-pass-through)
- [The HTTP/1.1 relays](#the-http11-relays)
- [The ephemeral lifecycle](#the-ephemeral-lifecycle)
- [How a vulnerable operation pairs with a safe counterpart](#how-a-vulnerable-operation-pairs-with-a-safe-counterpart)
- [How the lab is organised](#how-the-lab-is-organised)
- [Where to go next](#where-to-go-next)

## What the lab is for

Security scanners — SAST (static analysis of the source), SCA (dependency auditing), and DAST/manual testing against the running app — are only as trustworthy as the ground truth you measure them against. VCX is that ground truth. Every weakness in it is deliberate, has a stable ID (`<FAMILY>-<number>`, such as `SQL-003`), an automated test that proves it is exploitable, and a machine-readable expected finding. A scanner that misses one has produced a false negative you can point to.

Just as important, every vulnerable operation is paired with a **protected counterpart**: an operation that takes the *identical* payload and handles it safely. The counterpart is what a scanner must leave alone. A tool that flags the counterpart for the same weakness has produced a false positive you can point to. So the lab scores a scanner in both directions — what it catches and what it wrongly accuses — which a corpus of pure vulnerabilities cannot.

It is also a teaching lab. Each scenario is written up with the flaw explained, a reproduction that has actually been run against the lab, and a side-by-side comparison of the vulnerable operation and its counterpart.

**77 scenarios** live in the application code, across 20 families, plus **8 vulnerable dependency pins** that an SCA tool must report. All ten OWASP Top 10 categories and all ten OWASP API Security Top 10 categories are covered.

## The four services and their stores

VCX is a monorepo of four NestJS services, each the sole user of its own store, all held in memory:

| Service | Owns | Store | Adapter | Per-service doc |
| --- | --- | --- | --- | --- |
| `gateway` | The federated GraphQL schema, the REST pass-through, the status and documentation pages. The only public listener | none | Fastify | [gateway.md](services/gateway.md) |
| `accounts` | Users, sign-in, sessions, profiles, preferences, document storage | MongoDB | Fastify | [accounts.md](services/accounts.md) |
| `trading` | Markets, prices, wallets, deposits, orders, trades, reports | MySQL | Fastify | [trading.md](services/trading.md) |
| `notifications` | Price alerts, webhook deliveries, announcements | SQLite | Express | [notifications.md](services/notifications.md) |

Three services use the Fastify adapter and one uses the Express adapter, deliberately, so a scanner is exercised against both. The stores are deliberately varied too — a native MongoDB driver, and TypeORM over MySQL and SQLite — so that injection scenarios land on genuinely different query mechanisms. The services **never call each other**; any flow that needs two of them is two calls made by the client. That keeps each service buildable and testable on its own.

## The gateway: federated GraphQL and a REST pass-through

The gateway is the only process a client is meant to reach. It offers two surfaces:

- **A federated GraphQL schema.** Each backend service is an Apollo Federation 2 subgraph, written code-first; the gateway composes them into one schema at start-up. The `User` type is owned by `accounts`, while `trading` contributes `wallets` and `orders` to it and `notifications` contributes `alerts`. A single query such as `me { wallets { asset balance } orders { ... } }` is planned by the gateway and answered by several subgraphs at once, with neither subgraph aware of the other.
- **A REST pass-through** under `/api/v1`, plus status and documentation pages and the OpenAPI document at `/docs`.

Identity is verified at every hop: the gateway forwards the caller's token, and each service verifies it itself rather than trusting the gateway. Several of the gateway's own default settings are deliberate weaknesses — open introspection and GraphiQL, no query-depth limit, batched requests, stack traces in errors, permissive CORS on a subset of routes — which is why the gateway carries scenarios of its own (see [gateway.md](services/gateway.md)).

## The HTTP/1.1 relays

`accounts` and `trading` speak **HTTP/2 in cleartext (h2c)**. Common tools — curl, Postman, Newman and Burp — only negotiate HTTP/2 over TLS, and the lab runs without TLS, so those tools cannot talk to the two h2c services directly. To keep the backend services reachable for hands-on testing, the launcher opens a small **HTTP/1.1 relay in front of each**: `accounts` behind `127.0.0.1:3201` and `trading` behind `127.0.0.1:3202`. A relay carries each request through to the service over HTTP/2 and changes nothing about it. `notifications` already speaks HTTP/1.1 (the Express adapter has no HTTP/2), so it needs no relay. In a test, a service is reached over HTTP/1.1 through the harness helper rather than by opening a relay by hand.

## The ephemeral lifecycle

The application is not a service that stays up. It is **started, seeded, exercised, and stopped**:

1. **Start.** One command starts the three backend services; each starts its own in-memory database engine, loads the same fake data, and listens on loopback. The gateway then starts and composes the schema.
2. **Exercise.** Requests go to the gateway (or, for hands-on work on a backend, to its relay). `POST /api/v1/lab/reset` reloads the fake data at any time.
3. **Stop.** All four processes stop, the databases stop, and their data is gone.

Much of the design follows from this. Nothing persists, so there are no migrations or backups. Exploits are destructive by nature, and a reset undoes whatever they did. Every run starts from identical fake data, so an expected finding stays expected. There is no operational plumbing — no retries, caches, brokers, metrics or tracing — because those only matter for an application that stays up. What the lab *does* still guarantee: it binds to loopback only, uses only fake data and harmless markers, and stops cleanly.

## How a vulnerable operation pairs with a safe counterpart

This pairing is the heart of the lab. For each weakness:

- **The vulnerable operation** is a GraphQL field, a REST endpoint, or a process-wide setting that carries the flaw.
- **The protected counterpart** is an operation that receives the *identical* payload and keeps it inert — for example, a resolver that binds a parameter where the vulnerable one concatenated it into SQL. Where a second safe technique exists, there is a second counterpart.
- **A setting has no counterpart.** The application cannot run two values of a process-wide setting at once, so the scenario records the *hardened value* instead.

The counterpart's claim is always **scoped**: "this pattern defeats this flaw for identical input" — never "secure in general". That scoping is what makes a counterpart a fair false-positive test. The lab keeps roughly one and a half safe operations for every vulnerable one.

In code, names stay neutral: an identifier or a path describes the feature, never the flaw — so a scanner cannot cheat by reading the names. The flaw is named only in the documentation.

The [vulnerabilities index](vulnerabilities/index.md) lists all 77 scenarios with their counterparts; each [service doc](services/) gives the same view filtered to one service; and each per-scenario write-up explains *why* the counterpart holds.

## How the lab is organised

| Area | Holds |
| --- | --- |
| `apps/<service>/` | The four services' source and tests |
| `libs/` | Shared libraries used across services |
| `catalog/catalog.json` | **The source of truth:** one entry per scenario. The test ground truth and these docs are derived from it |
| `docs/` | This documentation: the [overview](overview.md), [architecture](architecture.md), [setup and testing](setup-and-testing.md), the [per-service](services/) and [per-family](vulnerabilities/index.md) views |
| `postman/` | One API request per scenario, run under Newman |
| `tests/` | Generated, committed ground truth (expected scanner findings, expected audit) and end-to-end suites |
| `.zazz/` | The planning and design records for people who *build* the lab |

## Where to go next

- **Run it and test it:** [setup-and-testing.md](setup-and-testing.md).
- **Demonstrate a weakness hands-on with Postman:** [demonstrating-with-postman.md](demonstrating-with-postman.md).
- **How it is put together, with diagrams:** [architecture.md](architecture.md).
- **How an exploit crosses between services:** [vulnerabilities/attack-paths.md](vulnerabilities/attack-paths.md).
- **The weaknesses by family, and how to score a scanner:** [vulnerabilities/index.md](vulnerabilities/index.md).
- **The weaknesses by service, each beside its counterpart:** [accounts](services/accounts.md) · [trading](services/trading.md) · [notifications](services/notifications.md) · [gateway](services/gateway.md).
- **The objective and the safety warning:** the repository [README](../README.md) and [SECURITY.md](../SECURITY.md).
