// The two snapshots the catalogue generates: the hash of every registered
// file, and what a scanner must report of each and leave alone.
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { counterpartsOf } from './catalogue.mjs';

/**
 * The SHA-256 of each file, by its path relative to the root.
 *
 * @param {string} root
 * @param {string[]} files
 * @returns {Promise<Record<string, string>>}
 */
export async function hashesOf(root, files) {
  const hashes = {};
  for (const file of files) {
    hashes[file] = createHash('sha256')
      .update(await readFile(path.join(root, file)))
      .digest('hex');
  }
  return hashes;
}

export const SCOPE_NOTE =
  'Per-source expectations for scanner evaluations. expectedFinding=true rows must be flagged (a miss is a false negative). expectedFinding=false rows are scoped claims: the file should NOT be flagged for the listed CWE, the flaw it is the registered safe control for; findings for unrelated issues are out of scope for this lab. Regenerate with: pnpm scenario:update';

/**
 * One row for each vulnerable file, which a scanner must report, and one for
 * each protected counterpart, which it must not report for the weakness that
 * counterpart guards against.
 *
 * @param {Record<string, any>[]} catalogue
 */
export function scannerFindingsIn(catalogue) {
  return {
    generatedFrom: 'catalog/catalog.json',
    scopeNote: SCOPE_NOTE,
    sources: catalogue
      .flatMap((entry) => [
        {
          id: entry.id,
          source: entry.source,
          expectedFinding: entry.expectedFinding,
          cwe: entry.cwe,
          scanner: entry.scanner,
        },
        ...counterpartsOf(entry).map((source) => ({
          id: `${entry.id}-safeControl`,
          controlFor: entry.id,
          source,
          expectedFinding: false,
          cwe: entry.cwe,
          scanner: entry.scanner,
        })),
      ])
      .sort(
        (a, b) => a.id.localeCompare(b.id) || a.source.localeCompare(b.source),
      ),
  };
}
