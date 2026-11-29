# gateway — vulnerabilities and their counterparts

*Store: no store of its own. The only public listener: a federated GraphQL schema over the three backend subgraphs, and a REST pass-through. Fastify adapter.*

This is the per-service view of the `gateway` service: every one of its **13** vulnerable operations, grouped by family, and beside each the protected counterpart(s) that receive the identical payload and keep it inert. The counterpart column names the catalogue's registered counterpart **source file(s)**; the per-scenario write-up gives the counterpart operation and *why* it holds. A setting cannot run two values at once, so its entry records a hardened value instead of a counterpart.

The source of truth is [`catalog/catalog.json`](../../catalog/catalog.json); this page is derived from it. For the flaw explained, reproduction and tests, follow each ID to its write-up. The cross-service table of all 77 scenarios is in the [vulnerabilities index](../vulnerabilities/index.md).

## Contents

- [XSS — Cross-site scripting (stored and reflected)](#xss) (1)
- [GQL — GraphQL configuration and schema](#gql) (5)
- [CONFIG — Security misconfiguration](#config) (4)
- [COOKIE — Cookie attributes and CSRF](#cookie) (1)
- [REDIR — Open redirect](#redir) (1)
- [INFO — Information exposure through logs and errors](#info) (1)

<a id="xss"></a>

## XSS — Cross-site scripting (stored and reflected)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [XSS-003](../vulnerabilities/xss.md#xss-003) | REST | `GET /api/v1/public/status` | The public status page greets the caller with their own markup | `status.controller.ts` |

<a id="gql"></a>

## GQL — GraphQL configuration and schema

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [GQL-001](../vulnerabilities/gql/GQL-001.md#gql-001) | setting | `introspection: true, graphiql: true (POST /graphql, GET /graphql with Accept: text/html)` | Introspection and the GraphiQL IDE served to anyone | Setting — hardened value (no counterpart operation) |
| [GQL-002](../vulnerabilities/gql/GQL-002.md#gql-002) | setting | `no validationRules (POST /graphql)` | No depth or complexity limit on the graph | Setting — hardened value (no counterpart operation) |
| [GQL-003](../vulnerabilities/gql/GQL-003.md#gql-003) | setting | `allowBatchedHttpRequests: true (POST /graphql)` | One HTTP request carries an array of GraphQL operations | Setting — hardened value (no counterpart operation) |
| [GQL-004](../vulnerabilities/gql/GQL-004.md#gql-004) | setting | `includeStacktraceInErrorResponses: true (POST /graphql)` | A stack trace in every GraphQL error | Setting — hardened value (no counterpart operation) |
| [GQL-007](../vulnerabilities/gql/GQL-007.md#gql-007) | setting | `accounts and notifications ask no credential on _entities and _service; the gateway presents x-internal-token on every subgraph fetch` | The backend federation queries answer any caller; the gateway proves itself, one subgraph asks for it, two do not | `subgraph-data.source.ts`, `graphql.module.ts`; also a hardened setting |

<a id="config"></a>

## CONFIG — Security misconfiguration

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [CONFIG-001](../vulnerabilities/config.md#config-001) | REST | `GET /api/v1/public/ticker` | CORS reflects any origin, with credentials | `markets.controller.ts` |
| [CONFIG-002](../vulnerabilities/config.md#config-002) | REST | `GET /api/v1/public/status` | No security headers on the public scope | `lab.controller.ts`, `status.controller.ts` |
| [CONFIG-003](../vulnerabilities/config.md#config-003) | REST | `GET /docs, GET /docs/json` | The OpenAPI document served with no authentication | `openapi.controller.ts` |
| [CONFIG-004](../vulnerabilities/config.md#config-004) | REST | `GET /api/v1/debug` | A debug endpoint returns the environment and the versions | `lab.controller.ts`, `diagnostics.controller.ts` |

<a id="cookie"></a>

## COOKIE — Cookie attributes and CSRF

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [COOKIE-003](../vulnerabilities/cookie.md#cookie-003) | REST | `POST /api/v1/profile/preferences` | A preference change a cross-site form can submit | `preferences.controller.ts` |

<a id="redir"></a>

## REDIR — Open redirect

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [REDIR-001](../vulnerabilities/redir.md#redir-001) | REST | `GET /api/v1/auth/redirect` | The post-sign-in redirect follows next wherever it points | `continue.controller.ts` |

<a id="info"></a>

## INFO — Information exposure through logs and errors

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [INFO-002](../vulnerabilities/info.md#info-002) | REST | `GET /api/v1/public/diagnostics` | The public diagnostics page answers a failure in full | `markets.controller.ts` |

---

*Every counterpart claim is scoped: the pattern defeats this flaw for the identical input, not "secure in general". A scanner report against a counterpart source, for the weakness it counters, is a false positive. See the [vulnerabilities index](../vulnerabilities/index.md#scoring-a-scanner).*
