# 002c-notifications, part 4 — execution sequence

*Section 8 of the specification's [index](README.md).*

## Contents

- [8. TDD Entry Point + Prescriptive Execution Sequence](#8-tdd-entry-point--prescriptive-execution-sequence)
  - [TDD Entry Point](#tdd-entry-point)
  - [Prescriptive Execution Sequence](#prescriptive-execution-sequence)
  - [Skeleton: `apps/notifications/src/config/environment.ts`](#skeleton-appsnotificationssrcconfigenvironmentts)
  - [Skeleton: `apps/notifications/src/webhooks/outbound-guard.service.ts`](#skeleton-appsnotificationssrcwebhooksoutbound-guardservicets)
  - [Skeleton: `apps/notifications/src/webhooks/webhook-client.service.ts`](#skeleton-appsnotificationssrcwebhookswebhook-clientservicets)
  - [Skeleton: `apps/notifications/src/webhooks/delivery.service.ts`](#skeleton-appsnotificationssrcwebhooksdeliveryservicets)
  - [Skeleton: the notifier and the two ways of running it](#skeleton-the-notifier-and-the-two-ways-of-running-it)
  - [Skeleton: `apps/notifications/src/alerts/user-notifications.resolver.ts`](#skeleton-appsnotificationssrcalertsuser-notificationsresolverts)
  - [Skeleton: the evaluation and its twin](#skeleton-the-evaluation-and-its-twin)

## 8. TDD Entry Point + Prescriptive Execution Sequence

The sequence is derived from [§6](03-criteria-and-tests.md#6-acceptance-criteria) and [§7](03-criteria-and-tests.md#7-test-strategy). "To confirm" marks a mechanism the design relies on that has not been run in this service yet.

### TDD Entry Point

The first test that must fail, then pass:

```ts
// apps/notifications/src/webhooks/outbound-guard.service.spec.ts
it('refuses an origin that is not on the allowlist, before any name is resolved', async () => {
  const guard = new OutboundGuardService(['http://127.0.0.1:4010'], lookup);
  expect(await guard.decisionFor('http://127.0.0.1:3000/api/v1/health')).toMatchObject({ allowed: false });
  expect(lookup).not.toHaveBeenCalled();
});
```

### Prescriptive Execution Sequence

Commit and push at the end of each phase.

**Phase 0: this specification**

0.1. Commit it as the first commit of the branch. Push with `--set-upstream`. Open the draft: `gh pr create --draft --base phase-1-foundation --title "Phase 2c: notifications"`.

**Phase 1: the pins, each with its family**

The pins are not installed up front. Each arrives with the first scenario family that reaches it ([D-14](02-decisions-and-rules.md#d-14--each-pin-arrives-with-the-first-scenario-family-that-reaches-it)): `node-fetch` 2.6.6 with SSRF, `ejs` 3.1.6 with DESER, `dot-prop` 4.1.0 with PROTO. After each install, `pnpm audit:update` and `pnpm audit:check`; expect the advisories of that pin under `apps/notifications` and exit 0.

**Phase 2: the store, the guard, the client (AC2 to AC6)**

2.1. `Environment`: `WEBHOOK_ALLOWED_ORIGINS`, a comma-separated list, default `http://127.0.0.1:4010`. `dot-prop.d.ts`.
2.2. The four entities, the repositories, the seed. `test/store.int-spec.ts`. Run `test:int`. Expect green.
2.3. The outbound guard and its unit test. The client: `node-fetch`, `redirect: 'manual'`, 5 seconds, the signature.
2.4. `test/support/`: the receiver on 4010, the stand-in, tokens, the start and stop of one service for a file. `test/stop.int-spec.ts`.
2.5. `evaluateAlerts`, with the comparison in a unit-tested rule. `test/functional.int-spec.ts`, the signed delivery.

**Phase 3: the protected counterparts (AC7, AC9, AC10)**

3.1. Settings: `setWebhookUrl`, `registerWebhook`, `setChannel`, `setChannels`, each in its own file.
3.2. Alerts: `alerts`, `createAlert` with the interceptor, `createRuleAlert`, `deleteAlert`, and the three `User` fields.
3.3. Webhooks: `previewWebhook`, `POST /internal/webhooks/test`. Alerts: the two imports.
3.4. Announcements: the notice and the notifier command, `broadcastAnnouncement`, `POST /internal/announcements/notify`, the JSON answer, the page. `JsonBodyMiddleware`, the views, `res.render()`.
3.5. Deliveries: `GET /internal/deliveries`.
3.6. `test/functional.int-spec.ts` to green, one test per operation. `test/authorization.int-spec.ts`. To confirm here: how a test captures what the logger is given.

**Phase 4: the vulnerable operations, by family (AC8)**

4.1. SSRF: `testWebhook`, `POST /internal/alerts/fetch`. `test/scenarios/ssrf.int-spec.ts`.
4.2. OS: `pingWebhook`, `POST /internal/announcements/send`. `test/scenarios/os.int-spec.ts`. To confirm: the notifier script under the shell-built command line.
4.3. DESER: `createSmartAlert` and the evaluation that runs `eval`. `test/scenarios/deser.int-spec.ts`.
4.4. XSS: `GET /internal/announcements/:id/html`. `test/scenarios/xss.int-spec.ts`.
4.5. PROTO: `setChannelByPath`. `test/scenarios/proto.int-spec.ts`. To confirm: that `dot-prop` 4.1.0 writes to `Object.prototype`, and that the typed input is read off it.
4.6. INJECT: `createLabeledAlert`. `test/scenarios/inject.int-spec.ts`.
4.7. ACCESS: `alertsOf`. `test/scenarios/access.int-spec.ts`.
4.8. `test/pins.int-spec.ts`.

After each family: `pnpm lint`, `pnpm format:check`, `pnpm build`, the unit tests and the integration tests, each exit code read.

**Phase 5: Postman, documentation, catalogue (AC12 to AC14)**

5.1. The ten requests. `pnpm test` for the two checks. To confirm: that a pre-request script can prepare state under Newman.
5.2. Start the lab on ports 4300 to 4312. Run each reproduction. Write the thirteen modules from what was run.
5.3. The catalogue file, checked with `validateAgainst`.
5.4. `pnpm test:api` on the builder's ports. Stop the lab. Check the six ports.

**Phase 6: verification**

6.1. [AC16](03-criteria-and-tests.md#6-acceptance-criteria): the three commands, the two test suites, the diff.
6.2. The verifier's checklist, each criterion PASS or FAIL with its evidence.
6.3. The report `.zazz/ephemeral/002c-notifications-report.md`, and the pull request body from `.github/pull_request_template.md`.

### Skeleton: `apps/notifications/src/config/environment.ts`

```ts
export class Environment {
  @Integer() @IsInt() @Min(1) @Max(65535) NOTIFICATIONS_PORT = 3103;
  @IsString() @MinLength(32) JWT_SECRET!: string;
  @IsString() @MinLength(32) INTERNAL_SERVICE_TOKEN!: string;

  /** The origins a webhook may be sent to, comma-separated. The test receiver by default. */
  @IsString()
  WEBHOOK_ALLOWED_ORIGINS = 'http://127.0.0.1:4010';

  /** The list, as the guard compares it. */
  get webhookOrigins(): string[] {
    return this.WEBHOOK_ALLOWED_ORIGINS.split(',').map((origin) => origin.trim()).filter((origin) => origin !== '');
  }
}
```

### Skeleton: `apps/notifications/src/webhooks/outbound-guard.service.ts`

```ts
export type OutboundDecision = { allowed: true } | { allowed: false; reason: string };

@Injectable()
export class OutboundGuardService {
  constructor(private readonly environment: Environment) {}

  /** Every rule but the name resolution. Resolves nothing. */
  decisionFor(url: string): OutboundDecision;

  /** Adds the resolution: the host must resolve to a loopback address. */
  async check(url: string): Promise<OutboundDecision>;
}
```

### Skeleton: `apps/notifications/src/webhooks/webhook-client.service.ts`

```ts
export interface Answer { status: number; body: string; }

@Injectable()
export class WebhookClientService implements OnApplicationShutdown {
  /** One POST through the outbound guard. Resolves with what was answered; never throws for a refusal or a failure. */
  post(url: string, payload: unknown): Promise<DeliveryOutcome>;
  /** How a delivery ended, whichever way it was made. */
  static outcomeOf(answer: Answer | null, error?: string): Pick<DeliveryEntity, 'status' | 'lastError' | 'responseBody' | 'deliveredAt'>;
}

export type DeliveryOutcome = { sent: false; reason: string } | { sent: true; answer: Answer } | { sent: true; error: string };
```

### Skeleton: `apps/notifications/src/webhooks/delivery.service.ts`

```ts
@Injectable()
export class DeliveryService {
  /** Records one attempt, whatever happened. `attempts` is always 1: there is no retry. */
  record(input: { alertId: number | null; userId: string; url: string } & Outcome): Promise<DeliveryEntity>;

  /** For each user whose webhook channel is on and who has a URL. */
  async toRecipients(send: (settings: UserSettingsEntity) => Promise<Outcome>): Promise<DeliveryEntity[]>;
}
```

### Skeleton: the notifier and the two ways of running it

```ts
// apps/notifications/scripts/notify.js — prints the notice it was asked to send, as plain text
//   node scripts/notify.js --title <title> --body <body> --url <url>

// announcements/notice.service.ts
export const NOTICE_TEMPLATE = 'announcement-notice';   // views/announcement-notice.ejs, fixed
export function plainNotice(input: AnnouncementInput): string;   // in process, no template engine

// announcements/notifier.service.ts
export class NotifierService {
  /** The fixed argument vector. One argument per value. */
  sendWithVector(input: AnnouncementInput, url: string): Promise<Outcome>;
}
```

The two twins, each in its own file, each with its marker on the line that is the weakness:

```ts
// announcements/announcements-send.controller.ts
const command = `node scripts/notify.js --title "${title}" --body "${rendered}" --url "${url}"`; // OS-001 / CWE-78: …
const rendered = ejs.render(announcement.body, { user: settings, title });                      // DESER-003 / CWE-1336: …
```

### Skeleton: `apps/notifications/src/alerts/user-notifications.resolver.ts`

```ts
@Resolver(() => User)
export class UserNotificationsResolver {
  @ResolveField(() => [Alert])
  alerts(@Parent() user: { id: string }, @CurrentUser() caller: TokenPayload): Promise<Alert[]>;

  @ResolveField(() => String, { nullable: true })
  webhookUrl(/* the same check */): Promise<string | null>;

  @ResolveField(() => JsonScalar)
  notificationSettings(/* the same check */): Promise<unknown>;
}

/** Reached without the global guard, so the check is here: the caller's own user, or an administrator. */
function requireOwnUser(caller: TokenPayload | undefined, userId: string): void;
```

```graphql
# apps/notifications/src/alerts/user.model.ts — the entity this service adds fields to
@ObjectType() @Directive('@key(fields: "id")') @Directive('@extends')
export class User { @Field(() => ID) @Directive('@external') id: string; }
```

### Skeleton: the evaluation and its twin

```ts
// alerts/alert-evaluation.service.ts — the safe comparison
crossed(alert: AlertEntity, price: string): boolean { return this.rule.crossed(alert, price); }

// alerts/smart-alert.evaluation.ts — called for an alert that has an expression
export function evaluateExpression(alert: AlertEntity, price: string, threshold: string | null): unknown {
  return eval(alert.expression); // DESER-002 / CWE-95: the stored expression is run as code
}
```

---
