// Starting the lab as four processes and stopping it again, cleanly.
import { spawn } from 'node:child_process';
import path from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { openRelay } from '../relay.mjs';
import {
  engineProcesses,
  leftovers,
  temporaryDirectories,
} from './footprint.mjs';
import { waitForHealth } from './health.mjs';
import {
  START_ORDER,
  SERVICES_WITH_A_RELAY,
  STOP_GRACE_MS,
  generateRunSecrets,
  portOf,
  relayPortOf,
  repositoryRoot,
} from './services.mjs';

/**
 * @typedef {object} StopOutcome
 * @property {string[]} forced The services that had to be killed instead of stopping.
 * @property {{ processes: { pid: number, name: string }[], directories: string[] }} leftBehind Engine processes
 *   and temporary directories observed since startup. The snapshot does not establish ownership.
 */

/**
 * @typedef {object} LabOptions
 * @property {string} [cwd] The repository. The built entry points are read from under it.
 * @property {NodeJS.ProcessEnv} [environment] Where the ports come from.
 * @property {{ write(line: string): unknown }} [output] Where each line a service prints goes, with its name in front.
 * @property {(line: string) => void} [log] Where the launcher's own messages go.
 * @property {string[]} [execArgv] Given to each service's Node, before its entry point. The end-to-end suite
 *   loads a watch for outgoing connections that way.
 * @property {AbortSignal} [signal] Aborting it abandons a start in progress: no further service is started,
 *   and the start fails once the services started so far have stopped. What stopped them is the caller.
 * @property {(stop: () => Promise<StopOutcome>) => void} [onStop] Called with the stop function before the first
 *   service starts, so that a caller can be ready to be interrupted at any moment.
 */

/**
 * Starts the lab as four processes, in start order, each healthy before the
 * next, with a relay in front of each service on HTTP/2. Stops everything if a
 * service fails to come up. Returns the gateway's address, the secrets of the
 * run, the relays, the processes, what they printed, and a `stop` function that
 * closes the relays first, stops the gateway next, then checks that nothing was
 * left behind.
 *
 * @param {LabOptions} [options]
 * @returns {Promise<{ url: string, secrets: { JWT_SECRET: string, INTERNAL_SERVICE_TOKEN: string }, relays: import('../relay.mjs').Relay[], children: Map<string, import('node:child_process').ChildProcess>, printed: () => string, stop: () => Promise<StopOutcome> }>}
 */
export async function startLab({
  cwd = repositoryRoot,
  environment = process.env,
  output = process.stdout,
  log = console.log,
  execArgv = [],
  signal,
  onStop,
} = {}) {
  const secrets = generateRunSecrets();
  const before = {
    processes: engineProcesses(),
    directories: temporaryDirectories(),
  };
  const children = new Map();
  const relays = [];
  const forced = [];
  const printed = [];
  const startupFailure = new AbortController();
  const readinessSignal = signal
    ? AbortSignal.any([signal, startupFailure.signal])
    : startupFailure.signal;
  const startupWatchers = [];

  const stopOne = async (service) => {
    const child = children.get(service.name);
    if (!child?.pid || child.exitCode !== null || child.signalCode !== null) {
      return;
    }
    // Nest closes the application on this signal: every store's engine is stopped first.
    const exited = new Promise((resolve) => child.once('exit', resolve));
    child.kill('SIGINT');
    if (
      !(await Promise.race([
        exited.then(() => true),
        delay(STOP_GRACE_MS, undefined, { ref: false }).then(() => false),
      ]))
    ) {
      log(
        `${service.name} did not stop within ${STOP_GRACE_MS / 1000} seconds: killing it.`,
      );
      forced.push(service.name);
      child.kill('SIGKILL');
      await exited;
    }
  };

  const stopLab = async () => {
    // The relays first, then the gateway: each is a caller of the services.
    await Promise.all(relays.map((relay) => relay.close()));
    // The gateway first: it is the one that talks to the others.
    for (const service of [...START_ORDER].reverse()) {
      await stopOne(service);
      const child = children.get(service.name);
      // A service killed without stopping has nothing more to say; one that stopped reports as it exits.
      if (child && !forced.includes(service.name)) {
        await Promise.race([
          drained(child),
          delay(STOP_GRACE_MS, undefined, { ref: false }),
        ]);
      }
    }
    // A machine-wide snapshot supports diagnostics only. Other local jobs may own these resources.
    return { forced, leftBehind: leftovers(before) };
  };
  let stopInProgress;
  const stop = () => (stopInProgress ??= stopLab());

  /** Resolves when nothing more will come from a service: it has exited and its output has been read to the end. */
  const drained = (child) =>
    Promise.all(
      [child.stdout, child.stderr]
        .filter(
          (stream) => stream && !stream.readableEnded && !stream.destroyed,
        )
        .map((stream) => new Promise((resolve) => stream.once('end', resolve))),
    );

  // From here a caller can stop what has started, before anything has.
  onStop?.(stop);

  try {
    // A relay is open before its service is, and carries a request to a service that is not up as a 502.
    for (const service of SERVICES_WITH_A_RELAY) {
      readinessSignal.throwIfAborted();
      log(
        `${service.name}: a relay on 127.0.0.1:${relayPortOf(service, environment)}, speaking HTTP/1.1`,
      );
      const relay = await openRelay({
        service: service.name,
        port: relayPortOf(service, environment),
        target: `http://127.0.0.1:${portOf(service, environment)}`,
      });
      if (readinessSignal.aborted) {
        await relay.close();
        readinessSignal.throwIfAborted();
      }
      relays.push(relay);
    }
    for (const service of START_ORDER) {
      // Interrupted while coming up: nothing more is started.
      readinessSignal.throwIfAborted();
      log(
        `${service.name}: starting on 127.0.0.1:${portOf(service, environment)}`,
      );
      const child = spawn(
        process.execPath,
        [...execArgv, path.join(cwd, 'apps', service.name, 'dist', 'main.js')],
        {
          cwd,
          env: { ...environment, ...secrets },
          stdio: ['ignore', 'pipe', 'pipe'],
        },
      );
      children.set(service.name, child);
      const onExit = (code, childSignal) =>
        startupFailure.abort(
          new Error(
            `${service.name} exited during startup (${childSignal ?? code}).`,
          ),
        );
      const onError = (error) =>
        startupFailure.abort(
          new Error(`Could not start ${service.name}: ${error.message}`, {
            cause: error,
          }),
        );
      child.once('exit', onExit);
      child.once('error', onError);
      startupWatchers.push({ child, onExit, onError });
      // Each line a service prints is passed on with its name in front, and kept.
      for (const [stream, write] of [
        [child.stdout, output.write.bind(output)],
        [child.stderr, output.write.bind(output)],
      ]) {
        let line = '';
        stream.setEncoding('utf8');
        stream.on('data', (chunk) => {
          for (const part of chunk.split(/(?<=\n)/)) {
            if (part.endsWith('\n')) {
              const whole = `${service.name} | ${line}${part}`;
              write(whole);
              printed.push(whole);
              line = '';
            } else {
              line += part;
            }
          }
        });
      }
      await waitForHealth(service, {
        environment,
        log,
        signal: readinessSignal,
      });
    }
    readinessSignal.throwIfAborted();
  } catch (error) {
    // Interrupted: whoever aborted the signal stops the services, once. For any other failure, they are stopped here.
    if (!signal?.aborted) {
      await stop();
    }
    throw error;
  } finally {
    for (const { child, onExit, onError } of startupWatchers) {
      child.off('exit', onExit);
      child.off('error', onError);
    }
  }
  return {
    url: `http://127.0.0.1:${portOf(START_ORDER.at(-1), environment)}`,
    stop,
    secrets,
    relays,
    children,
    printed: () => printed.join(''),
  };
}
