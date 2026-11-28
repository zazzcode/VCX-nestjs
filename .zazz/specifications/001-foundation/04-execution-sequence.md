# 001-foundation, part 4 — execution sequence

*Section 8 of the specification's [index](README.md).*

## Contents

- [8. TDD Entry Point + Prescriptive Execution Sequence](#8-tdd-entry-point--prescriptive-execution-sequence)
  - [TDD Entry Point](#tdd-entry-point)
  - [Prescriptive Execution Sequence](#prescriptive-execution-sequence)
  - [Skeletons](#skeletons)

## 8. TDD Entry Point + Prescriptive Execution Sequence

The sequence is derived from §6 and §7.

### TDD Entry Point

The first test that must fail, then pass:

```ts
// libs/config/src/environment.spec.ts
it('refuses to start without JWT_SECRET', () => {
  expect(() => loadEnvironment({ INTERNAL_SERVICE_TOKEN: 't'.repeat(32) })).toThrow(/JWT_SECRET/);
});
```

### Prescriptive Execution Sequence

Follow this order unless verified local evidence shows a safer one. Log each deviation.

**Phase 0: The three unknowns, in a throwaway project outside the repository**

0.1. A workspace with TypeScript 6.0.3 and one code-first federation subgraph on `FastifyAdapter({ http2: true })`. Run it. Expect a schema with `@key`, and a type error if the generator cannot read TypeScript 6 output.
0.2. `mongodb` 7.9.1 and `mongodb-memory-server` 11.4.0: one collection whose documents have a fixed string `_id`, inserted, found, updated and deleted through the driver; a unique index enforced; the collection dropped and recreated with its index.
0.3. `mysql-memory-server` 1.18.0: the time to download, the size of the download, the time to start on a warm cache, and a clean stop. The same measurements for `mongod`.
0.4. Record each result in the pull request and in the run log. Remove the throwaway directory.

**Phase 1: The workspace root**

1.1. `package.json`, `pnpm-workspace.yaml`, `tsconfig.base.json`, `.oxlintrc.json`, `.prettierrc`, `.prettierignore`, the Vitest configurations.
1.2. Run: `pnpm install`. Expect `ERR_PNPM_IGNORED_BUILDS` once, naming the packages that want a script; deny each; expect success.
1.3. Run: `pnpm lint`. Expect exit 0 on an empty tree.

**Phase 2: The libraries, each with its unit test first**

2.1. `libs/config`, `libs/lab-data`, `libs/graphql`.
2.2. Run: `pnpm test`. Expect green.
2.3. `libs/http2`, `libs/internal-auth`, `libs/testing`.
2.4. Run: `pnpm test && pnpm build`. Expect green.

**Phase 3: The applications, each started alone**

3.1. `accounts`: store, seed, health, GraphQL module, the `users` module. Run `pnpm --filter @zazzles/exchange-accounts test:int`. Expect green. This is the real proof of unknown (b).
3.2. `trading`, in the same order, with `orders`. Then `notifications`, with `announcements`.
3.3. `gateway`: the GraphQL module with `IntrospectAndCompose`, the data source, health, reset.
3.4. Commit and push after each.

**Phase 4: The end-to-end suite and the launcher**

4.1. `tests/e2e/global-setup.ts` on `libs/testing`. Run `pnpm test:e2e`. Expect green, and a failed run if the stop assertion is made to fail once.
4.2. `scripts/start.mjs`. Run it, interrupt it, check the footprint.

**Phase 5: Ground truth, Newman, CI**

5.1. `catalog/`, the two scripts and their unit tests. Run the five commands of AC13.
5.2. `postman/`. Run `pnpm test:api` against the running stack.
5.3. `.github/workflows/ci.yml`. Watch the run on the pull request.

**Phase 6: Documentation and verification**

6.1. `docs/setup-and-testing.md`, from the run log. `AGENTS.md`. The durable documents of §3.
6.2. The verifier of §12. Mark the pull request ready.

### Skeletons

Adaptive guidance. The signatures are the contract between a library and its four users.

#### `libs/config/src/index.ts`

```ts
export const LOOPBACK_HOST = '127.0.0.1';

export const services = {
  gateway:      { port: 'GATEWAY_PORT',      defaultPort: 3000, transport: 'http1' },
  accounts:     { port: 'ACCOUNTS_PORT',     defaultPort: 3101, transport: 'http2' },
  trading:      { port: 'TRADING_PORT',      defaultPort: 3102, transport: 'http2' },
  notifications: { port: 'NOTIFICATIONS_PORT', defaultPort: 3103, transport: 'http1' },
} as const;

// Throws, naming every variable that is missing or malformed.
export function loadEnvironment<T extends object>(environment: Record<string, string | undefined>): T;

// Throws unless the address is 127.0.0.1.
export function assertLoopbackListener(address: AddressInfo | string | null): void;
```

#### `libs/http2/src/index.ts`

```ts
// The WHATWG fetch signature over node:http2. One session per origin, closed on shutdown.
export class Http2ClientService implements OnApplicationShutdown {
  fetch(url: string | URL, init?: RequestInit): Promise<Response>;
  request<T>(method: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE', url: string, init?: { body?: unknown; headers?: Record<string, string> }): Promise<T>;
  onApplicationShutdown(): Promise<void>;
}

// The transport a service speaks, from the registry: HTTP/2 for accounts and trading.
export function fetcherFor(client: Http2ClientService, service: keyof typeof services): FetcherLike;

// 10 seconds, then ServiceUnavailableException.
export function withTimeout<T>(call: (signal: AbortSignal) => Promise<T>, ms?: number): Promise<T>;
```

#### `libs/internal-auth/src/index.ts`

```ts
export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';
export const SERVICE_TOKEN_KEY = 'serviceToken';
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
export const ServiceToken = () => SetMetadata(SERVICE_TOKEN_KEY, true);
export const CurrentUser = createParamDecorator((_data, context) => userOf(context));

// Global. Reads `authorization: Bearer …`, else the `vcx_session` cookie.
// Verifies HS256 with the algorithms pinned. Attaches { sub, sid, role } to the request.
export class AuthGuard implements CanActivate { /* … */ }

// Global. Refuses a role the token does not carry.
export class RolesGuard implements CanActivate { /* … */ }
```

#### `libs/testing/src/index.ts`

```ts
export interface ServiceOptions {
  module: Type<unknown>;
  adapter: AbstractHttpAdapter | undefined; // the adapter its service uses
  port: number;
}

// Starts one service, waits for /internal/health or /api/v1/health, records the protocol of every request.
export async function startService(options: ServiceOptions): Promise<ServiceHandle>;
export async function stopService(handle: ServiceHandle): Promise<void>;

export async function startLab(services: Record<'gateway' | 'accounts' | 'trading' | 'notifications', ServiceOptions>): Promise<LabHandle>;
export async function stopLab(lab: LabHandle): Promise<void>;

export function databaseFootprint(): Promise<{ pids: number[]; directories: string[] }>;
export function assertFootprintGone(before: Awaited<ReturnType<typeof databaseFootprint>>): Promise<void>;

// A token for a fake user, signed with the run's secret.
export function sessionToken(secret: string, claims: { sub: string; sid: string; role: 'ADMIN' | 'USER' }): string;
export function graphql(url: string, query: string, options?: { variables?: Record<string, unknown>; token?: string }): Promise<GraphQLResponse>;
```

#### `apps/<service>/src/main.ts`

```ts
await bootstrap(); // as the scaffold writes it
async function bootstrap() {
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ http2: true }));
  await app.listen(loadEnvironment(process.env).port, LOOPBACK_HOST);
  assertLoopbackListener(app.getHttpServer().address());
}
```

#### A store, as in `apps/accounts/src/database/mongo.store.ts`

```ts
@Injectable()
export class MongoStore implements OnApplicationShutdown {
  private starting?: Promise<{ uri: string; dbName: string }>;
  start(): Promise<{ uri: string; dbName: string }> { /* idempotent */ }
  async reset(): Promise<void> { /* drop and recreate each collection and its indexes, run the seed */ }
  async onApplicationShutdown(): Promise<void> { /* close the data source, stop mongod */ }
}
```

#### The gateway's data source

```ts
export class SubgraphDataSource extends RemoteGraphQLDataSource {
  willSendRequest({ request, context }: WillSendRequestOptions) {
    // authorization and cookie, and nothing else
  }
}
```

---
