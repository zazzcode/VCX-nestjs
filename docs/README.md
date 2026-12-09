# Running VCX

Use Node 24.11 or later and pnpm 12.23.0. The first integration run may download the disposable MongoDB and MySQL engines.

```sh
pnpm install --frozen-lockfile
pnpm build
pnpm start
```

The gateway runs at `127.0.0.1:3000`. Its GraphQL endpoint is `/graphql`. It also provides REST routes and serves the API document under `/docs`. The launcher prints the service addresses and the HTTP/1.1 relay addresses. Press Ctrl-C to stop the processes and discard the data.

## Tests

```sh
pnpm lint
pnpm format:check
pnpm size:check
pnpm test
pnpm test:int
pnpm test:e2e
pnpm test:api
```

Run the last three commands serially with the lab stopped. The API suite runs the four Postman collections with Newman. Each collection also works in Postman with the environment in `postman/`.
