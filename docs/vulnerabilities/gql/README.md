# `GQL` — GraphQL itself

Seven weaknesses of the graph, in three services. The `gateway` serves one graph at `POST /graphql`, composed at start from the three subgraphs, and four process-wide settings of that endpoint are weak on purpose: a local sample that lives for minutes has no reason to switch the developer conveniences off, and each is worth testing a scanner against (`GQL-001` to `GQL-004`). A setting has no twin, because the application cannot run both values at once, so each of these entries records the hardened value instead of a counterpart. A fifth, `GQL-007`, is a deployment-level setting: the federation queries of the backend services, `_entities` and `_service`, answer any caller in `accounts` and `notifications`, while the gateway presents its token on every fetch and `trading` requires it. Two operations trust the graph's own shape: a password hash is a selectable field of a legacy record type (`accounts`, `GQL-005`), and an order's `user` reference is built from an argument the caller chose (`trading`, `GQL-006`).

The `gateway` reproductions were run on 2026-11-27 against the gateway alone on `127.0.0.1:4400`, with stand-ins for the three subgraphs; `$A` is Alice's token. `GQL-005` runs against the accounts relay, `$RELAY` (`http://127.0.0.1:4111` on the builder's port set; `http://127.0.0.1:3201` on the defaults), with `$TOKEN` any signed-in user's token. `GQL-006` was run against `trading` alone on `127.0.0.1:4202`, through its HTTP/1.1 relay on `127.0.0.1:4212` (`$URL`, `http://127.0.0.1:3202` on the defaults). `GQL-007` was run on 2026-11-28 against the whole lab, with `$GATEWAY`, `$ACCOUNTS`, `$TRADING` and `$NOTIFICATIONS` the gateway, the accounts relay, the trading relay and `notifications`' own listener: `http://127.0.0.1:4400`, `http://127.0.0.1:4411`, `http://127.0.0.1:4412` and `http://127.0.0.1:4403` on the builder's port set, `http://127.0.0.1:3000`, `http://127.0.0.1:3201`, `http://127.0.0.1:3202` and `http://127.0.0.1:3103` on the defaults. Each counterpart's claim, and each hardened value's, is scoped: it names the setting or the operation and what it refuses for identical input. Nothing here says any endpoint is secure in general.

## Contents

| Scenario | What it is |
| --- | --- |
| [GQL-001](GQL-001.md) | introspection and the GraphiQL IDE, served to anyone |
| [GQL-002](GQL-002.md) | no depth or complexity limit |
| [GQL-003](GQL-003.md) | batched requests: many operations in one call |
| [GQL-004](GQL-004.md) | a stack trace in every error |
| [GQL-005](GQL-005.md) | the password hash is a field of the record |
| [GQL-006](GQL-006.md) | an entity reference built from the caller's input |
| [GQL-007](GQL-007.md) | the federation queries of the backend services answer any caller |
