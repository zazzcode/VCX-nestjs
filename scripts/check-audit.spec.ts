import { describe, expect, test } from 'vitest';
import {
  advisoryId,
  asText,
  changesBetween,
  differencesBetween,
  normalizeAudit,
  reconcile,
} from './check-audit.mjs';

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

describe('the audit output in one fixed order', () => {
  test('sorts the findings and the paths, so that only content is compared', () => {
    // The same audit twice, with the findings and the paths in the opposite order.
    const withFindings = (findings: Finding[]) =>
      auditOf({ ...A, findings }, B, C);
    const forward = withFindings([
      {
        version: '8.1.0',
        paths: [
          'apps__accounts>a>jsonwebtoken',
          'apps__accounts>z>jsonwebtoken',
        ],
      },
      { version: '8.5.1', paths: ['apps__accounts>jsonwebtoken'] },
    ]);
    const backward = withFindings([
      { version: '8.5.1', paths: ['apps__accounts>jsonwebtoken'] },
      {
        version: '8.1.0',
        paths: [
          'apps__accounts>z>jsonwebtoken',
          'apps__accounts>a>jsonwebtoken',
        ],
      },
    ]);

    expect(asText(normalizeAudit(backward))).toBe(
      asText(normalizeAudit(forward)),
    );
    expect(
      normalizeAudit(backward).advisories['1094729'].findings.map(
        (finding: Finding) => [finding.version, ...finding.paths],
      ),
    ).toEqual([
      [
        '8.1.0',
        'apps__accounts>a>jsonwebtoken',
        'apps__accounts>z>jsonwebtoken',
      ],
      ['8.5.1', 'apps__accounts>jsonwebtoken'],
    ]);
    // An advisory is kept under the number the audit gives it, in that order.
    expect(Object.keys(normalizeAudit(auditOf(C, A, B)).advisories)).toEqual([
      '1094729',
      '1094730',
      '1094731',
    ]);
  });

  test('keeps the retirements with the snapshot, each once', () => {
    expect(
      normalizeAudit(auditOf(), [
        'GHSA-zzzz-9999',
        'GHSA-aaaa-1111',
        'GHSA-aaaa-1111',
      ]).retired,
    ).toEqual(['GHSA-aaaa-1111', 'GHSA-zzzz-9999']);
    expect(normalizeAudit(auditOf()).retired).toEqual([]);
  });

  test('calls an advisory by its GitHub ID', () => {
    expect(advisoryId(A)).toBe('GHSA-aaaa-1111');
    expect(advisoryId({ ...B, github_advisory_id: undefined })).toBe(
      'node-serialize#1094730',
    );
  });
});

describe('what changed between two audits', () => {
  test('names the advisories that appeared and those that are no longer reported', () => {
    expect(
      changesBetween(
        normalizeAudit(auditOf(A, B)),
        normalizeAudit(auditOf(B, C)),
      ),
    ).toEqual({
      added: ['GHSA-cccc-3333'],
      removed: ['GHSA-aaaa-1111'],
    });
    expect(
      changesBetween(normalizeAudit(auditOf(A)), normalizeAudit(auditOf(A))),
    ).toEqual({ added: [], removed: [] });
  });

  test('says, one line each, what differs beyond an advisory coming or going', () => {
    const counted = (dependencies: number) =>
      normalizeAudit(auditOf(A), [], { dependencies });
    const retitled = auditOf({
      ...A,
      title: 'jsonwebtoken: a worse weakness than was thought',
    });

    expect(
      differencesBetween(
        counted(514),
        normalizeAudit(retitled, [], { dependencies: 512 }),
      ),
    ).toEqual([
      'Changed: GHSA-aaaa-1111. Compare the JSON.',
      "The audit's dependencies moved: 514 → 512",
    ]);
    expect(
      differencesBetween(normalizeAudit(auditOf()), {
        ...normalizeAudit(auditOf()),
        writtenByHand: true,
      }),
    ).toEqual([
      'Compare the JSON with the audit: no advisory and no count differs.',
    ]);
  });
});

describe('letting an advisory go', () => {
  test('a new advisory needs no permission: it becomes a finding the scanner must report', () => {
    const decision = reconcile(
      normalizeAudit(auditOf(A)),
      normalizeAudit(auditOf(A, B)),
    );

    expect(decision.refused).toEqual([]);
    expect(decision.added).toEqual(['GHSA-bbbb-2222']);
    expect(decision.retired).toEqual([]);
  });

  // The answer key must never lose a finding unnoticed.
  test('an advisory that is no longer reported is refused unless it was retired by name', () => {
    const unnamed = reconcile(
      normalizeAudit(auditOf(A, B)),
      normalizeAudit(auditOf(B)),
    );

    expect(unnamed.refused).toEqual([
      'The audit no longer reports GHSA-aaaa-1111. If that is intended, retire it by name: pnpm audit:update --retire GHSA-aaaa-1111',
    ]);

    const named = reconcile(
      normalizeAudit(auditOf(A, B)),
      normalizeAudit(auditOf(B)),
      ['GHSA-aaaa-1111'],
    );

    expect(named.refused).toEqual([]);
    expect(named.retired).toEqual(['GHSA-aaaa-1111']);
    expect(named.removed).toEqual(['GHSA-aaaa-1111']);
  });

  test('names an advisory that is still reported: there is nothing to retire', () => {
    expect(
      reconcile(normalizeAudit(auditOf(A)), normalizeAudit(auditOf(A)), [
        'GHSA-aaaa-1111',
      ]).refused,
    ).toEqual([
      'GHSA-aaaa-1111 is still reported by the audit: there is nothing to retire.',
    ]);
  });

  test('keeps earlier retirements, and drops one whose advisory is reported again', () => {
    const snapshot = normalizeAudit(auditOf(A), [
      'GHSA-cccc-3333',
      'GHSA-bbbb-2222',
    ]);

    const decision = reconcile(snapshot, normalizeAudit(auditOf(A, B)));

    expect(decision.refused).toEqual([]);
    expect(decision.retired).toEqual(['GHSA-cccc-3333']);
  });
});
