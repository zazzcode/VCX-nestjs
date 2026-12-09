// Asking a service whether it is up, over the transport its listener speaks,
// and waiting until it answers.
import { connect } from 'node:http2';
import { setTimeout as delay } from 'node:timers/promises';
import { HEALTH_TIMEOUT_MS, portOf } from './services.mjs';

/** Asks a service whether it is up, over the transport its listener speaks. Never throws. */
export function isHealthy(service, environment = process.env) {
  const url = new URL(
    `http://127.0.0.1:${portOf(service, environment)}${service.health}`,
  );
  return service.transport === 'http2'
    ? http2StatusIs(url, 200)
    : fetch(url, { signal: AbortSignal.timeout(2_000) }).then(
        (response) => response.status === 200,
        () => false,
      );
}

/** One HTTP/2 request over cleartext, with prior knowledge: that listener speaks nothing else. */
function http2StatusIs(url, expected) {
  return new Promise((resolve) => {
    const session = connect(url.origin);
    session.on('error', () => resolve(false));
    const stream = session.request({ ':path': url.pathname });
    let status = 0;
    stream.on('error', () => {
      session.destroy();
      resolve(false);
    });
    // The status travels with the response headers. It is not a property of the stream.
    stream.on('response', (head) => {
      status = Number(head[':status']);
    });
    // The response is read to its end before the session closes. A session closed over
    // an unread response stays open on both sides, and the service then waits on it when stopped.
    stream.on('data', () => {});
    stream.on('end', () => {
      session.close();
      resolve(status === expected);
    });
    stream.end();
  });
}

/** Resolves when the service answers its health path with 200. Rejects when it has not in time. */
export async function waitForHealth(
  service,
  {
    environment = process.env,
    timeoutMs = HEALTH_TIMEOUT_MS,
    log = () => {},
    signal,
  } = {},
) {
  const deadline = Date.now() + timeoutMs;
  let announcedAt = Date.now() + 2_000;
  for (;;) {
    if (await isHealthy(service, environment)) {
      return;
    }
    if (signal?.aborted) {
      throw new Error(`Interrupted while waiting for ${service.name}.`);
    }
    if (Date.now() > deadline) {
      throw new Error(
        `${service.name} did not answer on 127.0.0.1:${portOf(service, environment)} within ${Math.round(timeoutMs / 1000)} seconds`,
      );
    }
    if (Date.now() > announcedAt) {
      log(
        `${service.name} has not answered yet. The first start on a machine downloads a database binary first.`,
      );
      announcedAt = Infinity;
    }
    await delay(100);
  }
}
