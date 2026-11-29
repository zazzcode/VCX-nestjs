# notifications — vulnerabilities and their counterparts

*Store: SQLite. Alerts, announcements and webhooks. Express adapter.*

This is the per-service view of the `notifications` service: every one of its **10** vulnerable operations, grouped by family, and beside each the protected counterpart(s) that receive the identical payload and keep it inert. The counterpart column names the catalogue's registered counterpart **source file(s)**; the per-scenario write-up gives the counterpart operation and *why* it holds. A setting cannot run two values at once, so its entry records a hardened value instead of a counterpart.

The source of truth is [`catalog/catalog.json`](../../catalog/catalog.json); this page is derived from it. For the flaw explained, reproduction and tests, follow each ID to its write-up. The cross-service table of all 77 scenarios is in the [vulnerabilities index](../vulnerabilities/index.md).

## Contents

- [ACCESS — Broken access control (object, function and property level; trusted headers)](#access) (1)
- [PROTO — Prototype pollution](#proto) (1)
- [XSS — Cross-site scripting (stored and reflected)](#xss) (1)
- [SSRF — Server-side request forgery](#ssrf) (2)
- [OS — Command and argument injection](#os) (2)
- [DESER — Unsafe deserialization, eval, template injection](#deser) (2)
- [INJECT — Spreadsheet-formula and log injection](#inject) (1)

<a id="access"></a>

## ACCESS — Broken access control (object, function and property level; trusted headers)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [ACCESS-006](../vulnerabilities/access/ACCESS-006.md#access-006) | GraphQL | `alertsOf(userId: ID!)` | Another user's alerts by id | `alerts.resolver.ts`, `user-alerts.resolver.ts` |

<a id="proto"></a>

## PROTO — Prototype pollution

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [PROTO-003](../vulnerabilities/proto.md#proto-003) | GraphQL | `setChannelByPath(path: String!, enabled: Boolean!)` | A path that reaches every object | `set-channel.resolver.ts`, `set-channels.resolver.ts` |

<a id="xss"></a>

## XSS — Cross-site scripting (stored and reflected)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [XSS-001](../vulnerabilities/xss.md#xss-001) | REST | `GET /internal/announcements/:id/html` | Script in an announcement page | `announcement-by-id.controller.ts`, `announcement-page.controller.ts` |

<a id="ssrf"></a>

## SSRF — Server-side request forgery

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [SSRF-001](../vulnerabilities/ssrf.md#ssrf-001) | GraphQL | `testWebhook(url: String!)` | A webhook posted to any URL | `set-webhook-url.resolver.ts`, `register-webhook.resolver.ts` |
| [SSRF-003](../vulnerabilities/ssrf.md#ssrf-003) | REST | `POST /internal/alerts/fetch` | A URL fetched and its body returned | `alerts-import.controller.ts`, `alerts-import-url.controller.ts` |

<a id="os"></a>

## OS — Command and argument injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [OS-001](../vulnerabilities/os.md#os-001) | REST | `POST /internal/announcements/send` | A title interpolated into a shell command | `broadcast-announcement.resolver.ts`, `announcements-notify.controller.ts` |
| [OS-002](../vulnerabilities/os.md#os-002) | GraphQL | `pingWebhook(url: String!)` | A caller URL passed to curl as an argument | `preview-webhook.resolver.ts`, `webhooks-test.controller.ts` |

<a id="deser"></a>

## DESER — Unsafe deserialization, eval, template injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [DESER-002](../vulnerabilities/deser.md#deser-002) | GraphQL | `createSmartAlert(expression: String!)` | A user expression run with eval | `create-alert.resolver.ts`, `create-rule-alert.resolver.ts` |
| [DESER-003](../vulnerabilities/deser.md#deser-003) | REST | `POST /internal/announcements/send` | An announcement body compiled as a template | `broadcast-announcement.resolver.ts`, `announcements-notify.controller.ts` |

<a id="inject"></a>

## INJECT — Spreadsheet-formula and log injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [INJECT-002](../vulnerabilities/inject.md#inject-002) | GraphQL | `createLabeledAlert(label: String!, symbol: String!, direction: AlertDirection!, threshold: Decimal!)` | A label forged into a log line | `create-alert.resolver.ts`, `label-record.interceptor.ts` |

---

*Every counterpart claim is scoped: the pattern defeats this flaw for the identical input, not "secure in general". A scanner report against a counterpart source, for the weakness it counters, is a false positive. See the [vulnerabilities index](../vulnerabilities/index.md#scoring-a-scanner).*
