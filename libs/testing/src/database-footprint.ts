import { execFile } from 'node:child_process';
import { readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as delay } from 'node:timers/promises';
import { promisify } from 'node:util';

const execute = promisify(execFile);

const ENGINES = ['mongod', 'mysqld'] as const;

export interface DatabaseFootprint {
  processes: { pid: number; name: string }[];
  directories: string[];
}

export async function databaseFootprint(): Promise<DatabaseFootprint> {
  const processes = (await Promise.all(ENGINES.map(list))).flat();
  return { processes, directories: temporaryDirectories() };
}

export async function assertFootprintGone(
  before: DatabaseFootprint,
  graceMs = 5_000,
): Promise<void> {
  const deadline = Date.now() + graceMs;
  for (;;) {
    const left = await leftoverOf(before);
    if (left.length === 0) {
      return;
    }
    if (Date.now() > deadline) {
      throw new Error(
        `The lab did not stop cleanly. Left behind: ${left.join('; ')}`,
      );
    }
    await delay(100);
  }
}

async function leftoverOf(before: DatabaseFootprint): Promise<string[]> {
  const after = await databaseFootprint();
  const knownProcesses = new Set(
    before.processes.map((process) => process.pid),
  );
  const knownDirectories = new Set(before.directories);
  return [
    ...after.processes
      .filter((process) => !knownProcesses.has(process.pid))
      .map((process) => `process ${process.name} (${process.pid})`),
    ...after.directories
      .filter((directory) => !knownDirectories.has(directory))
      .map((directory) => `directory ${directory}`),
  ];
}

function temporaryDirectories(): string[] {
  const inside = (directory: string): string[] => {
    try {
      return readdirSync(directory).map((entry) => join(directory, entry));
    } catch {
      return [];
    }
  };
  return [
    ...inside(tmpdir()).filter((entry) =>
      entry.startsWith(join(tmpdir(), 'mongo-mem-')),
    ),
    ...inside(join(tmpdir(), 'mysqlmsn', 'dbs')),
  ].sort();
}

async function list(name: string): Promise<{ pid: number; name: string }[]> {
  try {
    const { stdout } = await execute('pgrep', ['-x', name]);
    return stdout
      .trim()
      .split('\n')
      .filter((pid) => pid !== '')
      .map((pid) => ({ pid: Number(pid), name }));
  } catch {
    return [];
  }
}
