# `LOGIC` — business-logic flaws

Five flaws in the rules that move money, all in `trading`: an amount nobody bounds (`LOGIC-001`), a balance read and then written (`LOGIC-002`), a price the caller names (`LOGIC-003`), money in a float (`LOGIC-004`), and a fill that is two writes instead of one transaction (`LOGIC-005`). Their protected counterparts are in `apps/trading/src/wallets/withdraw.resolver.ts`, `apps/trading/src/internal/internal.controller.ts`, `apps/trading/src/orders/place-order.resolver.ts`, `apps/trading/src/orders/buy-at-market.resolver.ts`, `apps/trading/src/money/convert-exact.resolver.ts`, `apps/trading/src/markets/tick-prices.resolver.ts` and `apps/trading/src/orders/settle-order.resolver.ts`.

`$URL` is trading's HTTP/1.1 relay, `http://127.0.0.1:4212` on the builder's port set and `http://127.0.0.1:3202` on the defaults; why a relay stands there is in [setup-and-testing.md](../../setup-and-testing.md#4-why-there-are-relays). `LOGIC-001`, `LOGIC-003` and `LOGIC-004` keep the reproductions their builder ran on 2026-11-27 against the service alone on `127.0.0.1:4202`, through the relay on `127.0.0.1:4212`. `LOGIC-002` and `LOGIC-005` were run again on 2026-11-28 against the whole lab, started by `pnpm start` on the port set 4600, 4601 to 4603, 4611, 4612, with the store reset to the fake data between reproductions by `POST /api/v1/lab/reset` on the gateway. `$A` is Alice's token, `$E` Erin's, `$AD` the administrator's, each obtained through the gateway's `signIn`; Erin starts with 500.00 dollars. Each counterpart's claim is scoped: this operation, receiving the identical input, keeps the money whole for the reason given. Nothing here says any operation is secure in general.

## Contents

| Scenario | What it is |
| --- | --- |
| [LOGIC-001](LOGIC-001.md) | `payout`: a negative amount credits the wallet |
| [LOGIC-002](LOGIC-002.md) | `payout`: the balance is read, then written |
| [LOGIC-003](LOGIC-003.md) | `quickBuy`: the caller's price is the price |
| [LOGIC-004](LOGIC-004.md) | `convert`: money in a float |
| [LOGIC-005](LOGIC-005.md) | `matchOrder`: an order filled twice |
