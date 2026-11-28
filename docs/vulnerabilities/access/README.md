# `ACCESS` — authorization

Ten weaknesses in three services, each an operation that answers to a token without settling what the token's holder may do. Four are the old clients' paths of `accounts`: an object read with no owner check (`ACCESS-001`), a role write with no role check (`ACCESS-003`), a profile route that takes the body as the change (`ACCESS-004`), and an internal route that believes a header (`ACCESS-005`). One query of `notifications` answers whichever user the argument names (`ACCESS-006`). Five are in `trading`: another user's object by id (`ACCESS-002`, `ACCESS-008`), an administrator's operation on a user's token (`ACCESS-007`, `ACCESS-009`), and a body merged into an entity as it arrived (`ACCESS-010`). The protected counterparts are in `apps/accounts/src/auth/auth.resolver.ts`, `apps/accounts/src/users/users.resolver.ts`, `apps/accounts/src/admin/admin.controller.ts`, `apps/accounts/src/profile/profile.resolver.ts`, `apps/accounts/src/profile/profile.controller.ts`, `apps/accounts/src/auth/auth.controller.ts`, `apps/notifications/src/alerts/alerts.resolver.ts`, `apps/notifications/src/alerts/user-alerts.resolver.ts`, `apps/trading/src/orders/orders.resolver.ts`, `apps/trading/src/orders/update-order.resolver.ts`, `apps/trading/src/wallets/wallet.resolver.ts`, `apps/trading/src/wallets/wallets-by-user.resolver.ts`, `apps/trading/src/wallets/deposit.resolver.ts`, `apps/trading/src/markets/tick-prices.resolver.ts` and `apps/trading/src/internal/internal.controller.ts`.

The `accounts` reproductions run against the accounts relay, `$RELAY` (`http://127.0.0.1:4111` on the builder's port set; `http://127.0.0.1:3201` on the defaults). `ACCESS-006` was run on 2026-11-27 against `notifications` alone on `127.0.0.1:3103`. The `trading` scenarios were run the same day against the service alone on `127.0.0.1:4202`, through its HTTP/1.1 relay on `127.0.0.1:4212` (`$URL`, `http://127.0.0.1:3202` on the defaults), the store reset to the fake data between them; `ACCESS-007` and `ACCESS-010` were run again on 2026-11-28 against the whole lab on the port set 4600, 4601 to 4603, 4611, 4612. `$ALICE` and `$A` are both Alice's token: the accounts commands as their builder ran them use the one, the trading and `notifications` commands the other. `$BOB` is Bob's token. Each counterpart's claim is scoped: this operation, receiving the identical input, refuses it for the reason given. Nothing here says any operation is secure in general.

## Contents

| Scenario | What it is |
| --- | --- |
| [ACCESS-001](ACCESS-001.md) | another account by identifier, with no ownership check |
| [ACCESS-002](ACCESS-002.md) | `orderDetails`: no ownership check |
| [ACCESS-003](ACCESS-003.md) | a user's token opens an administrator's account |
| [ACCESS-004](ACCESS-004.md) | the body of the legacy profile editor is the change |
| [ACCESS-005](ACCESS-005.md) | a header believed as identity |
| [ACCESS-006](ACCESS-006.md) | another user's alerts by id |
| [ACCESS-007](ACCESS-007.md) | `setReferencePrice`: a user moves a market |
| [ACCESS-008](ACCESS-008.md) | `walletOf`: another user's balances by id |
| [ACCESS-009](ACCESS-009.md) | `creditWallet`: a user credits a wallet |
| [ACCESS-010](ACCESS-010.md) | `PATCH /internal/orders/:id`: mass assignment |
