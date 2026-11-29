<a id="access-004"></a>
# ACCESS-004 — the body of the legacy profile editor is the change

*Part of [`ACCESS` — authorization](README.md).*

<a id="access-004-agent"></a>
## ACCESS-004 — agent reference

- **Source:** `apps/accounts/src/legacy/legacy-profile.controller.ts`
- **Operation:** REST `PATCH /internal/profile`
- **Sink:** The request body assigned onto the record property by property, in `apps/accounts/src/legacy/legacy-profile.controller.ts`
- **Flow:** `{"displayName":…,"role":"ADMIN"}` → every property written → the caller's own role changes
- **Counterparts:** `apps/accounts/src/profile/profile.resolver.ts` (`updateProfile`: a typed input), `apps/accounts/src/profile/profile.controller.ts` (`PUT /internal/profile`: the whitelist is on, fields copied by name)
- **Tests:** `apps/accounts/test/scenarios/crypto-access.int-spec.ts`
- **Expected finding:** CWE-915, SAST, on `apps/accounts/src/legacy/legacy-profile.controller.ts`. A report on the protected counterparts for this CWE is a false positive.

<a id="access-004-student"></a>
## ACCESS-004 — student guide

The old editor sent "the fields that changed", and the server wrote the change it was handed. A property the caller was never meant to set travels the same road as a display name, because nothing names the fields this route may write.

<a id="access-004-exploit"></a>
## ACCESS-004 — exploit lab

```console
$ curl -s -X PATCH $RELAY/internal/profile -H 'content-type: application/json' -H "authorization: Bearer $ALICE" \
    -d '{"displayName":"Alice Patched","role":"ADMIN"}' | jq '{id, role}'
{"id":"u-alice","role":"ADMIN"}
```

Alice's own record says she is an administrator, and the answer said so. The same body to `PUT /internal/profile`: 400 — the DTO declares two fields and a third is an error. To `updateProfile`: `BAD_USER_INPUT` — `role` is not a field of the input, so it is refused, not written.

<a id="access-004-safe"></a>
## ACCESS-004 — vulnerable and protected

| | Operation | Why |
| --- | --- | --- |
| Vulnerable | `PATCH /internal/profile` | The body is the change document: every property it carries is written |
| Counterpart 1 | `updateProfile` | A typed input; an unknown property is refused for this payload |
| Counterpart 2 | `PUT /internal/profile` | The global whitelist is on and the fields are copied by name |

**Scoped claim.** Each counterpart defeats this flaw for identical input: the body whose `role: ADMIN` becomes Alice's own role through the legacy PATCH is refused by `updateProfile`, whose input has no such field, and by `PUT /internal/profile`, whose DTO declares two fields and answers 400 to a third. The claim is not that a profile can carry nothing an attacker wants; only that this property is written through neither.

<a id="access-004-tests"></a>
## ACCESS-004 — tests

`apps/accounts/test/scenarios/crypto-access.int-spec.ts`, `ACCESS-004`: the PATCH writes `role: ADMIN` and the store agrees (then the lab reset restores Alice); both counterparts refuse the same body.

The collection `postman/accounts/vuln-nestjs.accounts.postman_collection.json` carries the request `ACCESS-004: the PATCH body writes the role`.
