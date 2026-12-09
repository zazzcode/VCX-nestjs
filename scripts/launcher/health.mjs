// Asking a service whether it is up, over the transport its listener speaks,
// and waiting until it answers.
import { connect } from 'node:http2';
import { setTimeout as delay } from 'node:timers/promises';
import { HEALTH_TIMEOUT_MS, portOf } from './services.mjs';

/** Asks a service whether it is up, over the transport its listener speaks. Never throws. */
export function isHealthy(service, environment = process.env, signal) {
  const url = new URL(
    `http://127.0.0.1:${portOf(service, environment)}${service.health}`,
  );
  const timeout = AbortSignal.timeout(2_000);
  const requestSignal = signal ? AbortSignal.any([signal, timeout]) : timeout;
  return service.transport === 'http2'
    ? http2StatusIs(url, 200, requestSignal)
    : fetch(url, { signal: requestSignal }).then(
        (response) => response.status === 200,
        () => false,
      );
}

/** One HTTP/2 request over cleartext, with prior knowledge: that listener speaks nothing else. */
function http2StatusIs(url, expected, signal) {
  return new Promise((resolve) => {
    if (signal.aborted) {
      resolve(false);
      return;
    }
    const session = connect(url.origin);
    const finish = (healthy) => {
      signal.removeEventListener('abort', cancel);
      resolve(healthy);
    };
    const cancel = () => {
      session.destroy();
      finish(false);
    };
    signal.addEventListener('abort', cancel, { once: true });
    session.on('error', cancel);
    const stream = session.request({ ':path': url.pathname });
    let status = 0;
    stream.on('error', cancel);
    // The status travels with the response headers. It is not a property of the stream.
    stream.on('response', (head) => {
      status = Number(head[':status']);
    });
    // The response is read to its end before the session closes. A session closed over
    // an unread response stays open on both sides, and the service then waits on it when stopped.
    stream.on('data', () => {});
    stream.on('end', () => {
      session.close();
      finish(status === expected);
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
    signal?.throwIfAborted();
    const healthy = await isHealthy(service, environment, signal);
    signal?.throwIfAborted();
    if (healthy) {
      return;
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
