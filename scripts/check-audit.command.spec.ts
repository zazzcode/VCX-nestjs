import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import { asText, checkAudit, normalizeAudit } from './check-audit.mjs';

interface Finding {
  version: string;
  paths: string[];
}

interface Advisory {
  id: number;
  github_advisory_id: string;
  module_name: string;
  title: string;
  severity: string;
  findings: Finding[];
}

const advisory = (
  id: number,
  github: string,
  module: string,
  findings: Finding[],
): Advisory => ({
  id,
  github_advisory_id: github,
  module_name: module,
  title: `${module}: a weakness`,
  severity: 'moderate',
  findings,
});

const A = advisory(1094729, 'GHSA-aaaa-1111', 'jsonwebtoken', [
  { version: '8.5.1', paths: ['apps__accounts>jsonwebtoken'] },
]);
const B = advisory(1094730, 'GHSA-bbbb-2222', 'node-serialize', [
  { version: '0.0.4', paths: ['apps__accounts>node-serialize'] },
]);
const C = advisory(1094731, 'GHSA-cccc-3333', 'lodash', [
  {
    version: '4.17.20',
    paths: [
      'apps__accounts>lodash',
      'apps__accounts>@nestjs/apollo>lodash.omit',
    ],
  },
]);

const auditOf = (...advisories: Advisory[]) => ({
  advisories: Object.fromEntries(
    advisories.map((advisory) => [String(advisory.id), advisory]),
  ),
  metadata: { vulnerabilities: { moderate: advisories.length } },
});

/** What the audit command returns: a nonzero exit with advisories in it. */
const auditAnswering = (parsed: unknown) => async () => ({
  code: 1,
  stdout: `${JSON.stringify(parsed)}\n`,
  stderr: '',
});

describe('the command', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) {
      rmSync(root, { recursive: true, force: true });
    }
  });

  /** A repository holding a snapshot, or none. */
  function repositoryWith(snapshot?: unknown): string {
    const root = mkdtempSync(path.join(tmpdir(), 'vuln-nestjs-audit-'));
    roots.push(root);
    if (snapshot !== undefined) {
      mkdirSync(path.join(root, 'tests'), { recursive: true });
      writeFileSync(
        path.join(root, 'tests/expected-audit.json'),
        asText(snapshot),
      );
    }
    return root;
  }

  test('passes while the audit says what the snapshot says, whatever the audit exit code was', async () => {
    const snapshot = normalizeAudit(auditOf(A, B), ['GHSA-cccc-3333']);

    const checked = await checkAudit({
      root: repositoryWith(snapshot),
      run: auditAnswering(auditOf(B, A)),
    });

    expect(checked).toEqual({
      written: false,
      problems: [],
      summary:
        'pnpm audit --prod matches the committed snapshot (2 advisories, 1 retired).',
    });
  });

  test('fails, naming a new advisory, and the count of its severity that moved with it', async () => {
    const checked = await checkAudit({
      root: repositoryWith(normalizeAudit(auditOf(A))),
      run: auditAnswering(auditOf(A, C)),
    });

    expect(checked.problems).toEqual([
      'The audit differs from tests/expected-audit.json.',
      'New advisories: GHSA-cccc-3333',
      'The audit\'s vulnerabilities moved: {"moderate":1} → {"moderate":2}',
    ]);
  });

  test('fails, naming an advisory that is no longer reported', async () => {
    const checked = await checkAudit({
      root: repositoryWith(normalizeAudit(auditOf(A, B))),
      run: auditAnswering(auditOf(B)),
    });

    expect(checked.problems).toEqual([
      'The audit differs from tests/expected-audit.json.',
      'No longer reported: GHSA-aaaa-1111',
      'The audit\'s vulnerabilities moved: {"moderate":2} → {"moderate":1}',
    ]);
  });

  // A dependency added or removed moves this count without touching an advisory.
  test('fails, naming a count that moved while no advisory did', async () => {
    const counted = (dependencies: number) =>
      normalizeAudit(auditOf(), [], { dependencies });

    const checked = await checkAudit({
      root: repositoryWith(counted(514)),
      run: auditAnswering(counted(512)),
    });

    expect(checked.problems).toEqual([
      'The audit differs from tests/expected-audit.json.',
      "The audit's dependencies moved: 514 → 512",
    ]);
  });

  test('fails when the snapshot was written by hand, and says that nothing it can name differs', async () => {
    const checked = await checkAudit({
      root: repositoryWith({
        ...normalizeAudit(auditOf(A)),
        reviewedByHand: true,
      }),
      run: auditAnswering(auditOf(A)),
    });

    expect(checked.problems).toEqual([
      'The audit differs from tests/expected-audit.json.',
      'Compare the JSON with the audit: no advisory and no count differs.',
    ]);
  });

  test("fails when an advisory's details changed, and says to compare the JSON", async () => {
    // A copy: the fixtures are shared, and changing one would change the snapshot too.
    const retitled = auditOf({
      ...A,
      title: 'jsonwebtoken: a worse weakness than was thought',
    });

    const checked = await checkAudit({
      root: repositoryWith(normalizeAudit(auditOf(A))),
      run: auditAnswering(retitled),
    });

    expect(checked.problems).toEqual([
      'The audit differs from tests/expected-audit.json.',
      'Changed: GHSA-aaaa-1111. Compare the JSON.',
    ]);
  });

  test('fails when there is no snapshot yet', async () => {
    const checked = await checkAudit({
      root: repositoryWith(),
      run: auditAnswering(auditOf()),
    });

    expect(checked.problems).toEqual([
      'tests/expected-audit.json is missing. Write it with: pnpm audit:update',
    ]);
  });

  test('fails when the audit did not produce JSON, and shows what it said', async () => {
    const checked = await checkAudit({
      root: repositoryWith(normalizeAudit(auditOf())),
      run: async () => ({
        code: 1,
        stdout: '',
        stderr:
          'ERR_PNPM_FETCH_404 : GET https://registry.npmjs.org/-/npm/v1/security/audits',
      }),
    });

    expect(checked.problems).toEqual([
      'The audit did not produce JSON (exit 1).',
      'ERR_PNPM_FETCH_404 : GET https://registry.npmjs.org/-/npm/v1/security/audits',
    ]);
    expect(checked.summary).toBe('The audit could not be read.');
  });

  test('writes the snapshot, with a new advisory in it', async () => {
    const root = repositoryWith(normalizeAudit(auditOf(A)));

    const written = await checkAudit({
      root,
      update: true,
      run: auditAnswering(auditOf(A, B)),
    });

    expect(written).toEqual({
      written: true,
      problems: [],
      summary:
        'Snapshot written: tests/expected-audit.json (2 advisories; audit exit 1; new: GHSA-bbbb-2222).',
    });
    expect(
      JSON.parse(
        readFileSync(path.join(root, 'tests/expected-audit.json'), 'utf8'),
      ).retired,
    ).toEqual([]);
  });

  test('writes a first snapshot where there was none, into a repository without the directory for it', async () => {
    const root = repositoryWith();

    const written = await checkAudit({
      root,
      update: true,
      run: auditAnswering(auditOf()),
    });

    expect(written.written).toBe(true);
    expect(written.summary).toBe(
      'Snapshot written: tests/expected-audit.json (0 advisories; audit exit 1).',
    );
    expect(
      JSON.parse(
        readFileSync(path.join(root, 'tests/expected-audit.json'), 'utf8'),
      ),
    ).toEqual({
      advisories: {},
      metadata: { vulnerabilities: { moderate: 0 } },
      retired: [],
    });
  });

  test('refuses to let an advisory go unnamed, and writes nothing', async () => {
    const root = repositoryWith(normalizeAudit(auditOf(A, B)));

    const refused = await checkAudit({
      root,
      update: true,
      run: auditAnswering(auditOf(B)),
    });

    expect(refused.written).toBe(false);
    expect(refused.problems).toEqual([
      'The audit no longer reports GHSA-aaaa-1111. If that is intended, retire it by name: pnpm audit:update --retire GHSA-aaaa-1111',
    ]);
    expect(
      JSON.parse(
        readFileSync(path.join(root, 'tests/expected-audit.json'), 'utf8'),
      ).advisories,
    ).toHaveProperty('1094729');
  });

  test('lets a named advisory go, and keeps its retirement in the snapshot', async () => {
    const root = repositoryWith(
      normalizeAudit(auditOf(A, B), ['GHSA-cccc-3333']),
    );

    const written = await checkAudit({
      root,
      update: true,
      retire: ['GHSA-aaaa-1111'],
      run: auditAnswering(auditOf(B)),
    });

    expect(written).toEqual({
      written: true,
      problems: [],
      summary:
        'Snapshot written: tests/expected-audit.json (1 advisories; audit exit 1; retired: GHSA-aaaa-1111).',
    });
    const snapshot = JSON.parse(
      readFileSync(path.join(root, 'tests/expected-audit.json'), 'utf8'),
    );
    expect(Object.keys(snapshot.advisories)).toEqual(['1094730']);
    expect(snapshot.retired).toEqual(['GHSA-aaaa-1111', 'GHSA-cccc-3333']);
  });

  test('refuses a retirement that names an advisory still reported', async () => {
    const root = repositoryWith(normalizeAudit(auditOf(A)));

    const refused = await checkAudit({
      root,
      update: true,
      retire: ['GHSA-aaaa-1111'],
      run: auditAnswering(auditOf(A)),
    });

    expect(refused.problems).toEqual([
      'GHSA-aaaa-1111 is still reported by the audit: there is nothing to retire.',
    ]);
  });
});
