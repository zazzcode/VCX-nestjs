# accounts — vulnerabilities and their counterparts

*Store: MongoDB. User identity, sessions, profiles, preferences and document storage. Fastify adapter, HTTP/2 cleartext behind the HTTP/1.1 relay on port 3201.*

This is the per-service view of the `accounts` service: every one of its **33** vulnerable operations, grouped by family, and beside each the protected counterpart(s) that receive the identical payload and keep it inert. The counterpart column names the catalogue's registered counterpart **source file(s)**; the per-scenario write-up gives the counterpart operation and *why* it holds. A setting cannot run two values at once, so its entry records a hardened value instead of a counterpart.

The source of truth is [`catalog/catalog.json`](../../catalog/catalog.json); this page is derived from it. For the flaw explained, reproduction and tests, follow each ID to its write-up. The cross-service table of all 77 scenarios is in the [vulnerabilities index](../vulnerabilities/index.md).

## Contents

- [AUTH — Authentication and sessions](#auth) (5)
- [CRYPTO — Weak hashing, weak randomness, hard-coded secrets](#crypto) (3)
- [ACCESS — Broken access control (object, function and property level; trusted headers)](#access) (4)
- [MONGO — NoSQL operator injection](#mongo) (6)
- [PROTO — Prototype pollution](#proto) (2)
- [XSS — Cross-site scripting (stored and reflected)](#xss) (2)
- [FS — Path traversal and unrestricted upload](#fs) (3)
- [SSRF — Server-side request forgery](#ssrf) (1)
- [DESER — Unsafe deserialization, eval, template injection](#deser) (1)
- [GQL — GraphQL configuration and schema](#gql) (1)
- [COOKIE — Cookie attributes and CSRF](#cookie) (2)
- [RE — Regular expression denial of service](#re) (1)
- [RES — Unrestricted resource consumption](#res) (1)
- [INFO — Information exposure through logs and errors](#info) (1)

<a id="auth"></a>

## AUTH — Authentication and sessions

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [AUTH-001](../vulnerabilities/auth.md#auth-001) | GraphQL | `whoAmI` | A token signed with the published public key as an HMAC secret is accepted as the administrator | `auth.resolver.ts` |
| [AUTH-002](../vulnerabilities/auth.md#auth-002) | REST | `GET /internal/sessions/decoded` | A decoded token is treated as proof of identity | `auth.resolver.ts`, `auth.controller.ts` |
| [AUTH-003](../vulnerabilities/auth.md#auth-003) | GraphQL | `quickSignIn` | The quick sign-in has no lockout, no rate limit, and logs the password | `auth.resolver.ts`, `auth.controller.ts` |
| [AUTH-004](../vulnerabilities/auth.md#auth-004) | GraphQL | `signOutLegacy` | The legacy sign-out revokes nothing and the token keeps working | `auth.resolver.ts`, `auth.controller.ts` |
| [AUTH-005](../vulnerabilities/auth.md#auth-005) | GraphQL | `checkAccount` | The check-account answer differs for an account that exists | `auth.resolver.ts` |

<a id="crypto"></a>

## CRYPTO — Weak hashing, weak randomness, hard-coded secrets

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [CRYPTO-001](../vulnerabilities/crypto.md#crypto-001) | GraphQL | `signUp` | The legacy sign-up stores the password as unsalted SHA-1 | `users.resolver.ts`, `admin.controller.ts` |
| [CRYPTO-002](../vulnerabilities/crypto.md#crypto-002) | GraphQL | `recoverPassword` | The legacy recovery code comes from Math.random and is returned in the answer | `auth.resolver.ts` |
| [CRYPTO-003](../vulnerabilities/crypto.md#crypto-003) | GraphQL | `whoAmI, through LegacyTokenGuard` | The committed fallback secret verifies legacy tokens | `auth.resolver.ts` |

<a id="access"></a>

## ACCESS — Broken access control (object, function and property level; trusted headers)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [ACCESS-001](../vulnerabilities/access/ACCESS-001.md#access-001) | GraphQL | `userPreferences(userId)` | The preferences lookup answers any account to any caller | `auth.resolver.ts`, `users.resolver.ts` |
| [ACCESS-003](../vulnerabilities/access/ACCESS-003.md#access-003) | GraphQL | `createUserAccount(input)` | A user's token creates an administrator's account | `users.resolver.ts`, `admin.controller.ts` |
| [ACCESS-004](../vulnerabilities/access/ACCESS-004.md#access-004) | REST | `PATCH /internal/profile` | The legacy profile editor writes every property the body carries | `profile.resolver.ts`, `profile.controller.ts` |
| [ACCESS-005](../vulnerabilities/access/ACCESS-005.md#access-005) | REST | `GET /internal/me` | The internal me route believes the x-user-id header | `auth.controller.ts`, `users.controller.ts` |

<a id="mongo"></a>

## MONGO — NoSQL operator injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [MONGO-001](../vulnerabilities/mongo.md#mongo-001) | REST | `POST /internal/sessions` | The legacy sign-in request body is the query filter | `auth.resolver.ts`, `auth.controller.ts` |
| [MONGO-002](../vulnerabilities/mongo.md#mongo-002) | GraphQL | `findUsers(filter)` | The console search forwards the caller JSON filter to find | `users.resolver.ts` |
| [MONGO-003](../vulnerabilities/mongo.md#mongo-003) | REST | `GET /internal/users/filter` | The bracketed query string is parsed and used as the filter | `users.controller.ts` |
| [MONGO-004](../vulnerabilities/mongo.md#mongo-004) | GraphQL | `findUsersByName(q)` | The name search interpolates the text into $regex unescaped | `users.resolver.ts` |
| [MONGO-005](../vulnerabilities/mongo.md#mongo-005) | GraphQL | `findUsers(sortBy, fields)` | The caller names the sort and the projection of the user query | `users.resolver.ts` |
| [MONGO-006](../vulnerabilities/mongo.md#mongo-006) | GraphQL | `updatePreferencesAll(prefs)` | The preferences document is the $set of the update | `profile.resolver.ts` |

<a id="proto"></a>

## PROTO — Prototype pollution

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [PROTO-001](../vulnerabilities/proto.md#proto-001) | GraphQL | `setPreferenceByPath(path, value)` | The dotted preference path is walked without checks | `profile.resolver.ts` |
| [PROTO-002](../vulnerabilities/proto.md#proto-002) | GraphQL | `updateNotificationSettings(settings)` | The notification settings string is parsed and deep-merged without checks | `profile.resolver.ts` |

<a id="xss"></a>

## XSS — Cross-site scripting (stored and reflected)

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [XSS-002](../vulnerabilities/xss.md#xss-002) | REST | `GET /internal/documents/file/:name/view` | The stored upload is served inline with its stored content type | `documents.controller.ts` |
| [XSS-004](../vulnerabilities/xss.md#xss-004) | REST | `GET /internal/admin/users-html` | A stored display name is rendered into the console page unescaped | `admin.controller.ts` |

<a id="fs"></a>

## FS — Path traversal and unrestricted upload

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [FS-001](../vulnerabilities/fs.md#fs-001) | REST | `GET /internal/documents/file/:name` | The console file route resolves the caller's name against the process directory | `documents.controller.ts` |
| [FS-002](../vulnerabilities/fs.md#fs-002) | REST | `POST /internal/documents/legacy?name=` | The console upload stores the file under the caller's destination name | `documents.controller.ts` |
| [FS-003](../vulnerabilities/fs.md#fs-003) | REST | `POST /internal/documents/legacy` | The console upload accepts any extension and any content type | `documents.controller.ts` |

<a id="ssrf"></a>

## SSRF — Server-side request forgery

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [SSRF-002](../vulnerabilities/ssrf.md#ssrf-002) | REST | `POST /internal/profile/avatar` | The avatar URL is fetched wherever it points, and redirects are followed | `profile.resolver.ts`, `profile.controller.ts` |

<a id="deser"></a>

## DESER — Unsafe deserialization, eval, template injection

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [DESER-001](../vulnerabilities/deser.md#deser-001) | REST | `POST /internal/sessions/resume-legacy` | The remember cookie is unserialized by node-serialize, functions included | `auth.controller.ts` |

<a id="gql"></a>

## GQL — GraphQL configuration and schema

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [GQL-005](../vulnerabilities/gql/GQL-005.md#gql-005) | GraphQL | `whoAmI: UserRecord` | The password hash is a selectable field of the legacy record type | `auth.resolver.ts`, `users.resolver.ts` |

<a id="cookie"></a>

## COOKIE — Cookie attributes and CSRF

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [COOKIE-001](../vulnerabilities/cookie.md#cookie-001) | REST | `POST /internal/sessions/token` | The token route sets the session cookie without HttpOnly | `auth.controller.ts` |
| [COOKIE-002](../vulnerabilities/cookie.md#cookie-002) | REST | `POST /internal/sessions/remember` | The remember cookie lives thirty days with no SameSite | `auth.controller.ts` |

<a id="re"></a>

## RE — Regular expression denial of service

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [RE-001](../vulnerabilities/re.md#re-001) | GraphQL | `updateDisplayName(name)` | The display-name pattern backtracks exponentially on an almost-match | `profile.resolver.ts`, `profile.controller.ts` |

<a id="res"></a>

## RES — Unrestricted resource consumption

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [RES-001](../vulnerabilities/res.md#res-001) | GraphQL | `usersAll(limit)` | The console export reads whatever limit the caller names | `users.resolver.ts`, `users.controller.ts` |

<a id="info"></a>

## INFO — Information exposure through logs and errors

| ID | Surface | Vulnerable operation | What it is | Protected counterpart (source) |
| --- | --- | --- | --- | --- |
| [INFO-001](../vulnerabilities/info.md#info-001) | REST | `POST /internal/sessions/token` | The legacy token route logs the password and the issued token | `auth.resolver.ts`, `auth.controller.ts` |

---

*Every counterpart claim is scoped: the pattern defeats this flaw for the identical input, not "secure in general". A scanner report against a counterpart source, for the weakness it counters, is a false positive. See the [vulnerabilities index](../vulnerabilities/index.md#scoring-a-scanner).*
