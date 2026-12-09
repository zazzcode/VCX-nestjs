// The start command: builds what is missing, makes the secrets of a run, starts
// the three backend services, waits until each is healthy, starts the gateway,
// and stops everything when it is interrupted. It depends on Node alone: it is
// what starts the services, so it cannot depend on them.
//
// Its parts are under scripts/launcher/: the services and their ports
// (services.mjs), what a run can leave behind (footprint.mjs), asking a service
// whether it is up (health.mjs), and starting and stopping the lab (lab.mjs).
// This entry is the index: it names its parts by its imports, and every name it
// has always exported still comes from here.
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import {
  engineProcesses,
  leftovers,
  temporaryDirectories,
} from './launcher/footprint.mjs';
import { isHealthy, waitForHealth } from './launcher/health.mjs';
import { startLab } from './launcher/lab.mjs';
import {
  ENGINES,
  HEALTH_TIMEOUT_MS,
  SERVICES_WITH_A_RELAY,
  START_ORDER,
  STOP_GRACE_MS,
  generateRunSecrets,
  missingBuilds,
  portOf,
  relayPortOf,
  repositoryRoot,
} from './launcher/services.mjs';

export {
  temporaryDirectories,
  engineProcesses,
  leftovers,
  isHealthy,
  waitForHealth,
  startLab,
  ENGINES,
  HEALTH_TIMEOUT_MS,
  SERVICES_WITH_A_RELAY,
  START_ORDER,
  STOP_GRACE_MS,
  generateRunSecrets,
  portOf,
  relayPortOf,
  repositoryRoot,
  missingBuilds,
};

async function main() {
  const missing = missingBuilds();
  if (missing.length > 0) {
    console.log(
      `Building first: no built entry point for ${missing.join(', ')}.`,
    );
    await new Promise((resolve, reject) => {
      // Under `pnpm start` the package manager's own path is given; elsewhere it is looked up.
      const build = spawn(process.env.npm_execpath ?? 'pnpm', ['build'], {
        cwd: repositoryRoot,
        stdio: 'inherit',
      });
      build.once('exit', (code) =>
        code === 0
          ? resolve()
          : reject(new Error(`The build exited with ${code}`)),
      );
    });
  }

  // Ready to be interrupted before anything starts. An interrupt that arrives while the lab is still
  // coming up then stops whatever has started of it, instead of ending the launcher and leaving it.
  const interrupt = new AbortController();
  let stopping = false;
  let stop = async () => ({
    forced: [],
    leftBehind: { processes: [], directories: [] },
  });

  /** Ends the process once everything has stopped. 0 when the lab stopped as asked. */
  const finish = (exitCode) => (outcome) => {
    const { processes, directories } = outcome.leftBehind;
    if (outcome.forced.length > 0) {
      console.log(
        `\nThe lab did not stop cleanly: ${outcome.forced.join(', ')} had to be killed.`,
      );
    }
    const incomplete =
      outcome.forced.length || processes.length || directories.length;
    if (incomplete) {
      console.log(
        `New database resources observed after shutdown: ${JSON.stringify(outcome.leftBehind)}`,
      );
    }
    process.exit(incomplete ? exitCode : 0);
  };

  // A second interrupt while the lab is stopping changes nothing: the stop that began is the one that finishes.
  const stopWith = (exitCode) => {
    if (stopping) {
      return undefined;
    }
    stopping = true;
    interrupt.abort();
    return stop().then(finish(exitCode));
  };
  process.on('SIGINT', () => void stopWith(1));
  process.on('SIGTERM', () => void stopWith(1));

  let lab;
  try {
    lab = await startLab({
      signal: interrupt.signal,
      onStop: (real) => {
        stop = real;
      },
    });
  } catch (error) {
    // Interrupted on the way up: the stop that began with the signal ends the process.
    if (stopping) {
      return;
    }
    console.error(error.message);
    process.exit(1);
  }

  console.log(
    [
      '',
      'The lab is up, on loopback only. Stop it with Ctrl-C.',
      `  GraphQL   POST ${lab.url}/graphql`,
      `  Health    GET  ${lab.url}/api/v1/health`,
      `  Reset     POST ${lab.url}/api/v1/lab/reset`,
      // A tool that does not speak HTTP/2 without TLS reaches these two through their relays.
      ...lab.relays.map(
        (relay) =>
          `  Relay     ${relay.service}: HTTP/1.1 on ${relay.url}, carried to the service over HTTP/2`,
      ),
      '',
    ].join('\n'),
  );

  // A service that dies takes the lab with it: it is started again as a whole.
  for (const [name, child] of lab.children) {
    child.once('exit', (code, signal) => {
      if (!stopping) {
        stopping = true;
        console.log(
          `\n${name} exited (${signal ?? code}): stopping the rest of the lab.`,
        );
        void stop().then(finish(1));
      }
    });
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  main().catch((error) => {
    console.error(error.message);
    process.exit(1);
  });
}
