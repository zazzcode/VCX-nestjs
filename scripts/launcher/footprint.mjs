// What a run of the lab can leave behind: the temporary directories of its
// database engines, the engine processes, and the difference between two
// moments of them.
import { execFileSync } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ENGINES } from './services.mjs';

/**
 * The temporary directories one run can leave behind: the data directory of a
 * `mongod` the lab starts, and of a `mysqld`. The binaries the two packages
 * cache are not among them: those stay, and are reused.
 */
export function temporaryDirectories(base = tmpdir()) {
  const inside = (directory) => {
    try {
      return readdirSync(directory).map((entry) => path.join(directory, entry));
    } catch {
      return [];
    }
  };
  return [
    ...inside(base).filter((entry) =>
      entry.startsWith(path.join(base, 'mongo-mem-')),
    ),
    ...inside(path.join(base, 'mysqlmsn', 'dbs')),
  ].sort();
}

/**
 * The database engine processes that are running. A machine may run its own;
 * only those that appear while the lab runs are ever the lab's.
 */
export function engineProcesses() {
  const pids = (name) => {
    try {
      return execFileSync('pgrep', ['-x', name], { encoding: 'utf8' })
        .trim()
        .split('\n')
        .filter((pid) => pid !== '')
        .map((pid) => ({ pid: Number(pid), name }));
    } catch {
      // pgrep exits with 1 when no such process runs, or is not installed.
      return [];
    }
  };
  return ENGINES.flatMap(pids).sort((a, b) => a.pid - b.pid);
}

/** What exists now and did not when the lab started: what a stop that was not clean leaves. */
export function leftovers(
  before,
  now = { processes: engineProcesses(), directories: temporaryDirectories() },
) {
  const knownProcesses = new Set(
    before.processes.map((process) => process.pid),
  );
  const knownDirectories = new Set(before.directories);
  return {
    processes: now.processes.filter(
      (process) => !knownProcesses.has(process.pid),
    ),
    directories: now.directories.filter(
      (directory) => !knownDirectories.has(directory),
    ),
  };
}
