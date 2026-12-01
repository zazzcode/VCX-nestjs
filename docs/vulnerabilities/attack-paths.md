# Attack paths — one call, two services

Most of the lab's weaknesses live in one service and are exploited in one request. A smaller, more interesting group turns the lab's own shape against it: a single client call to the gateway ends as a request the lab makes to a **different** service it fronts. This page shows that cross-service path and how a protected counterpart breaks it. For the topology it rides on, see [architecture.md](../architecture.md#the-shape-of-it); to drive it yourself, see [demonstrating-with-postman.md](../demonstrating-with-postman.md).

## Contents

- [Why a cross-service path exists](#why-a-cross-service-path-exists)
- [The worked example: SSRF-001](#the-worked-example-ssrf-001)
- [The vulnerable path](#the-vulnerable-path)
- [Where the counterpart breaks the path](#where-the-counterpart-breaks-the-path)
- [The same shape elsewhere](#the-same-shape-elsewhere)
- [What it is not](#what-it-is-not)

## Why a cross-service path exists

The gateway is the only listener a client is meant to reach, but it is not the only listener. Every backend service binds a loopback port for the lab's own use, and the two HTTP/2 services each carry an HTTP/1.1 relay as well. Those addresses answer anyone already **inside** the machine — and a service that takes a URL from a caller and fetches it is a way in. The request is then made with the service's own network position and identity, not the caller's, so it reaches `/internal/*` routes that are protected by position rather than by a token.

That is server-side request forgery, and in this lab it is literally a cross-service hop: the client speaks only to the gateway, the gateway relays the operation to `notifications`, and `notifications` makes the forged request to a sibling service.

## The worked example: SSRF-001

| | |
| --- | --- |
| Scenario | [SSRF-001](ssrf.md#ssrf-001) — a webhook posted to any URL |
| Service | `notifications` |
| Operation | `testWebhook(url: String!)`, GraphQL, any signed-in user |
| Source | `apps/notifications/src/webhooks/test-webhook.resolver.ts` |
| Sink | `WebhookClientService.send(url, payload)` — `node-fetch`, `redirect: 'follow'`, no outbound guard |
| Counterparts | `apps/notifications/src/settings/set-webhook-url.resolver.ts`, `apps/notifications/src/settings/register-webhook.resolver.ts` |

`testWebhook` exists to try a webhook out before saving it, so it takes the whole URL from the caller and POSTs to it with no check. Point that URL at a sibling service's internal endpoint and the service fetches it from inside the lab; the delivery record even carries the answer's body back.

## The vulnerable path

One client call to the gateway reaches `notifications`, which then reaches a **sibling** service — the cross-service hop drawn in full, as the whole-lab test sends it (`tests/e2e/scenarios-ssrf.e2e-spec.ts`):

```mermaid
sequenceDiagram
  actor C as Client
  participant G as gateway<br/>(public, HTTP/1.1)
  participant N as notifications<br/>(subgraph)
  participant T as trading<br/>(a sibling, on its relay)
  C->>G: POST /graphql<br/>testWebhook(url: "http://127.0.0.1:3202/internal/health")
  G->>N: relay the mutation (the caller's token forwarded)
  Note over N: no outbound guard —<br/>deliverToUnchecked
  N->>T: POST the caller's URL (from inside the lab)
  T-->>N: 404 — Cannot POST /internal/health
  N-->>G: delivery record { status, lastError, responseBody }
  G-->>C: the sibling's own answer, read back
```

The client never addressed `trading`; the gateway never meant to; the forged request was made by `notifications`, with the lab's own reach. The route answers `GET` only, so `trading`'s answer is its own `404`: the proof of the forgery is that the sibling answered at all, and that its answer came back to a caller who never addressed it — the record reads `FAILED`, `the receiver answered 404`, and carries `Cannot POST /internal/health` in its `responseBody`. The commands and what they printed, through the gateway, are in [demonstrating-with-postman.md §5](../demonstrating-with-postman.md#5-drive-one-vulnerable-operation-and-its-counterpart) (run 2026-12-01). Against the service alone, with a one-line stand-in listener playing the sibling, the answer is a `200` whose body carries the harmless marker `zazzles-lab-marker`: that reproduction is in [ssrf.md § SSRF-001 — exploit lab](ssrf.md#ssrf-001-exploit) (run 2026-11-27).

## Where the counterpart breaks the path

The counterpart takes the **identical** URL and never opens the connection. The outbound guard runs before any request: the scheme must be `http`/`https`, the origin must be on the webhook allowlist, the host must resolve to loopback-only in the allowed way, and redirects are not followed.

```mermaid
sequenceDiagram
  actor C as Client
  participant G as gateway
  participant N as notifications
  participant T as trading (a sibling)
  C->>G: POST /graphql<br/>setWebhookUrl(url: "http://127.0.0.1:3202/internal/health")
  G->>N: relay the mutation
  Note over N,T: outbound guard — the origin is not on the allowlist,<br/>so no request is ever made to T
  N-->>G: BAD_USER_INPUT — "the origin … is not on the webhook allowlist"
  G-->>C: refused, nothing saved
```

**Scoped claim.** The counterpart defeats this flaw for this input: the allowlist comparison happens before any socket is opened, so the URL that reached `trading` through `testWebhook` is refused. It is not a claim that the service is safe for every URL — an origin already on the allowlist is still fetched. The counterpart is what a scanner must leave alone; a CWE-918 report against it is a false positive ([ssrf.md § SSRF-001 — vulnerable and protected](ssrf.md#ssrf-001-safe)).

## The same shape elsewhere

- [SSRF-003](ssrf.md#ssrf-003) — `POST /internal/alerts/fetch` (via the gateway, `POST /api/v1/alerts/fetch`): where SSRF-001 lets a caller *touch* an internal endpoint, this one GETs it and returns the status and body, so any internal answer that carries state is **read** across the hop. Its counterparts import the content with no fetch, or fetch through the same outbound guard.
- [SSRF-002](ssrf.md#ssrf-002) — the legacy avatar route on `accounts` fetches a caller's URL wherever it points, redirects followed; the same cross-service reach, from a different service.

The full set, with every source, sink, counterpart and test, is in [ssrf.md](ssrf.md).

## What it is not

No service calls another service as part of its own work — that invariant holds ([ADR-010](../../.zazz/architecture/decisions/ADR-010-services-never-call-each-other.md)). The cross-service hop here is the *exploit* reaching across loopback, not a designed dependency: `notifications` has no idea it fetched a sibling, only that it fetched a URL a caller gave it. Every address is loopback, every token and body is fake, and what comes back across the hop is the answer to one harmless request — a `404` body from a real sibling, or the marker `zazzles-lab-marker` from the stand-in.
