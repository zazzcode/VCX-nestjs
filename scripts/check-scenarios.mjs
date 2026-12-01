// Scenario ground truth, generated from catalog/catalog.json and committed:
//
// 1. tests/expected-hashes.json: the SHA-256 of every registered file, the
//    vulnerable one and its protected counterparts. A scenario's source cannot
//    change without the change being seen.
// 2. tests/expected-scanner-findings.json: what a scanner must report, per file,
//    and what it must leave alone.
//
// `pnpm scenario:check` fails when either has drifted from the catalogue, or
// when the catalogue itself is not right. Review the change, then re-snapshot
// with `pnpm scenario:update`.
//
// The catalogue is validated against catalog/catalog.schema.json, the entries
// are read as a catalogue, the requests under postman/ are named, and the two
// snapshots are built: those are the four parts under scripts/scenario-check/
// (schema.mjs, catalogue.mjs, requests.mjs, ground-truth.mjs). This entry is
// the index: it names its parts by its imports, and every name it has always
// exported still comes from here.
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  DESIGNED_IN,
  POSTMAN_IN,
  counterpartsOf,
  designedIds,
  filesOf,
  inCodeUnitOrder,
  problemsIn,
  registeredFiles,
} from './scenario-check/catalogue.mjs';
import {
  SCOPE_NOTE,
  hashesOf,
  scannerFindingsIn,
} from './scenario-check/ground-truth.mjs';
import { requestedIds } from './scenario-check/requests.mjs';
import { validateAgainst } from './scenario-check/schema.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repositoryRoot = path.resolve(here, '..');

const read = (root, file) => readFile(path.join(root, file), 'utf8');

export { validateAgainst };
export {
  DESIGNED_IN,
  POSTMAN_IN,
  counterpartsOf,
  designedIds,
  filesOf,
  inCodeUnitOrder,
  problemsIn,
  registeredFiles,
};
export { requestedIds };
export { hashesOf, SCOPE_NOTE, scannerFindingsIn };

/**
 * Compares the committed ground truth with what the catalogue says now, and
 * writes it when `update` is set. Writing is refused while anything is wrong
 * with the catalogue: a snapshot must never capture a mistake.
 *
 * @param {{ update?: boolean, root?: string }} [options]
 * @returns {Promise<{ written: boolean, problems: string[], summary: string }>}
 */
export async function checkScenarios({
  update = false,
  root = repositoryRoot,
} = {}) {
  const problems = [];
  const catalogue = JSON.parse(await read(root, 'catalog/catalog.json'));
  const schema = JSON.parse(await read(root, 'catalog/catalog.schema.json'));
  const designed = await read(root, DESIGNED_IN);

  problems.push(...validateAgainst(catalogue, schema, schema));
  const entries = Array.isArray(catalogue) ? catalogue : [];
  const exists = (file) =>
    readFile(path.join(root, file)).then(
      () => true,
      () => false,
    );
  const requested = await requestedIds(root);
  problems.push(...(await problemsIn(entries, designed, exists, requested)));

  const files = registeredFiles(entries);
  const hashes = {};
  for (const file of files) {
    try {
      Object.assign(hashes, await hashesOf(root, [file]));
    } catch {
      problems.push(`missing on disk: ${file}`);
    }
  }
  const findings = scannerFindingsIn(entries);
  const requestedAmong = entries.filter((entry) =>
    requested.has(entry.id),
  ).length;
  const all = [...new Set(problems)];

  if (update) {
    if (all.length > 0) {
      return {
        written: false,
        problems: all,
        summary: 'Nothing was written: the catalogue is not right.',
      };
    }
    await mkdir(path.join(root, 'tests'), { recursive: true });
    await writeFile(
      path.join(root, 'tests/expected-hashes.json'),
      `${JSON.stringify(hashes, null, 2)}\n`,
    );
    await writeFile(
      path.join(root, 'tests/expected-scanner-findings.json'),
      `${JSON.stringify(findings, null, 2)}\n`,
    );
    return {
      written: true,
      problems: [],
      summary: `Snapshots written: tests/expected-hashes.json (${files.length} files) and tests/expected-scanner-findings.json (${findings.sources.length} rows).`,
    };
  }

  const expectedHashes = JSON.parse(
    await read(root, 'tests/expected-hashes.json'),
  );
  for (const file of Object.keys(expectedHashes)) {
    if (!hashes[file]) {
      all.push(
        `tests/expected-hashes.json lists ${file}, which the catalogue no longer registers`,
      );
    }
  }
  for (const [file, hash] of Object.entries(hashes)) {
    if (expectedHashes[file] !== hash) {
      all.push(
        `${file} changed: expected ${String(expectedHashes[file]).slice(0, 12)}…, the file hashes to ${hash.slice(0, 12)}…`,
      );
    }
  }
  const expectedFindings = JSON.parse(
    await read(root, 'tests/expected-scanner-findings.json'),
  );
  if (JSON.stringify(expectedFindings) !== JSON.stringify(findings)) {
    all.push(
      'tests/expected-scanner-findings.json does not match catalog/catalog.json',
    );
  }

  return {
    written: false,
    problems: all,
    summary:
      `The catalogue is sound; ${entries.length} of ${designedIds(designed).length} designed scenarios are registered; ` +
      `${files.length} registered files match tests/expected-hashes.json; tests/expected-scanner-findings.json matches the catalogue (${findings.sources.length} rows); ` +
      `${requestedAmong} of ${entries.length} registered scenarios have a request under ${POSTMAN_IN}/.`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  checkScenarios({ update: process.argv.includes('--update') })
    .then(({ written, problems, summary }) => {
      if (problems.length > 0) {
        console.error(
          `FAIL: the scenario ground truth is not right:\n  ${problems.join('\n  ')}`,
        );
        console.error(
          '  Review the change, then re-snapshot with: pnpm scenario:update',
        );
        process.exit(1);
      }
      console.log(`${written ? 'WRITTEN' : 'PASS'}: ${summary}`);
    })
    .catch((error) => {
      console.error(`FAIL: ${error.message}`);
      process.exit(1);
    });
}
