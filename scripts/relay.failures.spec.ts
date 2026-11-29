import { createServer as createHttpServer } from 'node:http';
import { createServer as createHttp2Server } from 'node:http2';
import type { AddressInfo, Socket } from 'node:net';
import { setTimeout as delay } from 'node:timers/promises';
import { afterAll, beforeAll, describe, expect, test } from 'vitest';
import { answersOn, openRelay, type Relay } from './relay.mjs';

/** What the service behind the relay was asked, and over what. */
interface Seen {
  method: string | undefined;
  path: string | undefined;
  scheme: string | undefined;
  authority: string | undefined;
  headers: Record<string, string | string[] | undefined>;
  body: string;
  version: string | undefined;
}

const LARGE_ANSWER = JSON.stringify({ title: 'x'.repeat(300_000) });

/**
 * Stands in for a Fastify service on HTTP/2 cleartext. It records what each
 * request arrives as, answers `/large` with a long body, and echoes the rest.
 * It closes the way a service of the lab closes: by closing its listener and
 * waiting for its connections to end, never by ending them itself.
 */
async function standInService(): Promise<{
  server: ReturnType<typeof createHttp2Server>;
  port: number;
  seen: Seen[];
  openConnections: () => number;
  stop: () => Promise<void>;
}> {
  const server = createHttp2Server();
  const seen: Seen[] = [];
  const connections = new Set<Socket>();
  server.on('session', (session) => {
    // Kept by reference: once the session closes, Node has taken its socket away and reading it again throws.
    const socket = session.socket;
    connections.add(socket);
    socket.once('close', () => connections.delete(socket));
  });
  server.on('request', (request, response) => {
    const headers = request.headers;
    let body = '';
    request.setEncoding('utf8');
    request.on('data', (chunk) => {
      body += chunk;
    });
    request.on('end', () => {
      seen.push({
        method: headers[':method'],
        path: headers[':path'],
        scheme: headers[':scheme'],
        authority: headers[':authority'],
        headers,
        body,
        version: request.httpVersion,
      });
      const path = headers[':path'];
      if (path === '/slow') {
        // An answer that stays open until the caller's request is closed.
        response.writeHead(200, { 'content-type': 'application/json' });
        response.write('{"first":');
        return;
      }
      if (path === '/stream') {
        // An answer that comes in pieces, with no length to tell in advance: a file or a feed.
        response.writeHead(200, { 'content-type': 'text/plain' });
        response.write('first ');
        setTimeout(() => response.end('last'), 50);
        return;
      }
      const answer =
        path === '/large'
          ? LARGE_ANSWER
          : JSON.stringify({
              method: headers[':method'],
              path,
              contentType: headers['content-type'],
              authorization: headers['authorization'],
              kept: headers['x-kept'],
              body,
            });
      // With its length stated, as Fastify states it.
      response.writeHead(200, {
        'content-type': 'application/json',
        'content-length': Buffer.byteLength(answer),
        'set-cookie': ['a=1', 'b=2'],
        'x-through': 'yes',
      });
      response.end(answer);
    });
  });
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  return {
    server,
    port,
    seen,
    openConnections: () => connections.size,
    stop: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
      }),
  };
}

/** Opens a relay on a port of its own before the file's tests, and closes it after them. */
function useRelay(target: () => string): () => Relay {
  let relay: Relay | undefined;
  beforeAll(async () => {
    relay = await openRelay({ service: 'lab', port: 0, target: target() });
  });
  afterAll(async () => {
    await relay?.close();
  });
  return () => relay as Relay;
}

const post = (
  url: string,
  body: unknown,
  headers: Record<string, string> = {},
) =>
  fetch(url, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

const portOf = (relay: Relay): number => Number(new URL(relay.url).port);

/** Resolves when the count reaches zero, and fails the test, naming what stayed open, when it does not within two seconds. */
async function expectNothingOpen(
  what: string,
  count: () => number,
): Promise<void> {
  for (const _ of Array.from({ length: 40 })) {
    if (count() === 0) {
      return;
    }
    await delay(50);
  }
  expect(count(), `${what} still open`).toBe(0);
}

describe('a relay when the service does not answer', () => {
  // Nothing listens on port 1.
  const relay = useRelay(() => 'http://127.0.0.1:1');

  test('answers 502 in the shape the lab uses, and takes the next request', async () => {
    const first = await post(`${relay().url}/graphql`, {
      query: '{ orders { id } }',
    });

    expect(first.status).toBe(502);
    expect(await first.json()).toEqual({
      statusCode: 502,
      error: 'Bad Gateway',
      message: 'lab did not answer',
    });

    expect((await post(`${relay().url}/graphql`, {})).status).toBe(502);
    expect(relay().openSessions()).toBe(0);
  });
});

describe('a relay and its caller', () => {
  let service: Awaited<ReturnType<typeof standInService>>;
  // The service is up before the relay that leads to it is opened.
  beforeAll(async () => {
    service = await standInService();
  });

  afterAll(async () => {
    await service.stop();
  });

  const relay = useRelay(() => `http://127.0.0.1:${service.port}`);

  // The service's answer never ends on its own. Without the relay closing the request, the connection
  // to the service would stay open for good.
  test('closes the request to the service when the caller goes away before the answer is over', async () => {
    const controller = new AbortController();
    // Resolves once the answer has begun.
    const response = await fetch(`${relay().url}/slow`, {
      signal: controller.signal,
    });
    const reading = response.text();
    controller.abort();

    await expect(reading).rejects.toThrow();
    await expectNothingOpen('relay sessions', relay().openSessions);
    await expectNothingOpen(
      'connections at the service',
      service.openConnections,
    );
  });

  // A listener on any other address would be reachable from outside this machine.
  test('listens on the IPv4 loopback address only', async () => {
    expect(await answersOn(portOf(relay()))).toBe(true);
    expect(await answersOn(portOf(relay()), '::1')).toBe(false);
  });

  test('closes without waiting for a caller that holds a connection open, and releases its port', async () => {
    // A keep-alive connection, which the caller means to use for another request.
    const idle = await fetch(`${relay().url}/anything`);
    await idle.text();

    await expect(
      Promise.race([
        relay().close(),
        delay(2_000).then(() => {
          throw new Error('The relay waited for its caller.');
        }),
      ]),
    ).resolves.toBeUndefined();

    expect(await answersOn(portOf(relay()))).toBe(false);
    expect(relay().openSessions()).toBe(0);
    // A stop that is asked for twice changes nothing.
    await relay().close();
  });
});

describe('a relay that cannot listen', () => {
  test('says which service and which port, instead of starting', async () => {
    const taken = createHttpServer();
    await new Promise<void>((resolve) => taken.listen(0, '127.0.0.1', resolve));
    const { port } = taken.address() as AddressInfo;

    try {
      await expect(
        openRelay({ service: 'accounts', port, target: 'http://127.0.0.1:1' }),
      ).rejects.toThrow(
        `The relay to accounts could not listen on 127.0.0.1:${port}`,
      );
    } finally {
      await new Promise<void>((resolve) => taken.close(() => resolve()));
    }
  });
});
