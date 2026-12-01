// The services the launcher starts: their order, their ports, the secrets of a
// run, what needs building first, and the two timeouts of a start and a stop.
import { randomBytes } from 'node:crypto';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repositoryRoot = path.resolve(here, '..', '..');

/**
 * @typedef {object} Service
 * @property {string} name
 * @property {number} port Where the service listens by default.
 * @property {string} portVariable The variable that moves it.
 * @property {'http1' | 'http2'} transport What its listener speaks.
 * @property {number} [relayPort] Where a relay in front of it listens by default. Set for a service on HTTP/2 only.
 * @property {string} [relayPortVariable] The variable that moves the relay.
 * @property {string} health The path that answers 200 once the service is up.
 */

/**
 * The services, in the order they start. The gateway composes the graph at
 * start, so the others are healthy before it boots. Each speaks on its own
 * listener: HTTP/2 cleartext or HTTP/1.1, which decides how its health is asked.
 * A service on HTTP/2 has a relay in front of it, a listener on HTTP/1.1 that
 * carries each request to it: curl, Postman, Newman and Burp do not speak HTTP/2
 * without TLS.
 *
 * @type {readonly Service[]}
 */
export const START_ORDER = Object.freeze([
  Object.freeze({
    name: 'accounts',
    port: 3101,
    portVariable: 'ACCOUNTS_PORT',
    transport: 'http2',
    relayPort: 3201,
    relayPortVariable: 'ACCOUNTS_RELAY_PORT',
    health: '/internal/health',
  }),
  Object.freeze({
    name: 'trading',
    port: 3102,
    portVariable: 'TRADING_PORT',
    transport: 'http2',
    relayPort: 3202,
    relayPortVariable: 'TRADING_RELAY_PORT',
    health: '/internal/health',
  }),
  Object.freeze({
    name: 'notifications',
    port: 3103,
    portVariable: 'NOTIFICATIONS_PORT',
    transport: 'http1',
    health: '/internal/health',
  }),
  Object.freeze({
    name: 'gateway',
    port: 3000,
    portVariable: 'GATEWAY_PORT',
    transport: 'http1',
    health: '/api/v1/health',
  }),
]);

/** The database engines the backend services start, by process name. */
export const ENGINES = Object.freeze(['mongod', 'mysqld']);

/**
 * The first start on a machine downloads two database binaries before the
 * backend services can answer, so waiting for health gets a long allowance.
 */
export const HEALTH_TIMEOUT_MS = 15 * 60 * 1000;

/** A service that does not stop after an interrupt is given this long before it is killed. */
export const STOP_GRACE_MS = 10_000;

/** Two secrets for one run. Nothing sensitive is read from the environment, and nothing is written to disk. */
export function generateRunSecrets() {
  return {
    JWT_SECRET: randomBytes(32).toString('hex'),
    INTERNAL_SERVICE_TOKEN: randomBytes(32).toString('hex'),
  };
}

/** The port a service listens on: its own variable, else its default. */
export function portOf(service, environment = process.env) {
  return Number(environment[service.portVariable] ?? service.port);
}

/** The services that speak HTTP/2, and so have a relay in front of them, in start order. */
export const SERVICES_WITH_A_RELAY = Object.freeze(
  START_ORDER.filter((service) => service.relayPort !== undefined),
);

/** The port a service's relay listens on: its own variable, else its default. */
export function relayPortOf(service, environment = process.env) {
  return Number(environment[service.relayPortVariable] ?? service.relayPort);
}

/** The services whose built entry point is missing, in start order. */
export function missingBuilds(root = repositoryRoot) {
  return START_ORDER.filter(
    (service) =>
      !existsSync(path.join(root, 'apps', service.name, 'dist', 'main.js')),
  ).map((service) => service.name);
}
