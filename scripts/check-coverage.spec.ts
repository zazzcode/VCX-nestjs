import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, test } from 'vitest';
import {
  API_TOP_10,
  MINIMUM_TWINS,
  PINS,
  PINS_CATEGORY,
  TOP_10,
  checkCoverage,
  coveredIn,
  missingCategories,
  twinsIn,
  versionsIn,
} from './check-coverage.mjs';

// SC4 and SC7 as one command: a category no scenario covers is named, with the
// pins' own category carried by the eight pins; a library is named when one
// workspace holds it vulnerable and another holds a version which is not.

const entry = (id: string, top10: string, api?: string) => ({
  id,
  owasp: { top10, ...(api ? { api } : {}) },
});

// One entry per category, so that removing one removes one category: the Top 10
// but A06, the pins' own; then the API list, an entry each.
const entries = [
  ...TOP_10.filter((category) => category !== PINS_CATEGORY).map(
    (category, index) =>
      entry(`TOP-${String(index + 1).padStart(3, '0')}`, category),
  ),
  ...API_TOP_10.map((category, index) =>
    entry(`API-${String(index + 1).padStart(3, '0')}`, 'A01', category),
  ),
];

const vulnerable = new Map([
  ['ejs', new Set(['3.1.6'])],
  ['jsonwebtoken', new Set(['8.5.1'])],
  ['only-one', new Set(['1.0.0'])],
  ['everywhere', new Set(['2.0.0'])],
  ['within-one', new Set(['1.0.0'])],
  ['not-advisory', new Set()],
]);

const versions = (held: Record<string, string[]>) =>
  new Map(Object.entries(held).map(([name, list]) => [name, new Set(list)]));

const byWorkspace: [string, Map<string, Set<string>>][] = [
  [
    'accounts',
    versions({
      ejs: ['3.1.10'],
      'only-one': ['1.0.0'],
      everywhere: ['2.0.0'],
      'within-one': ['1.0.0', '2.0.0'],
      'not-advisory': ['1.0.0'],
    }),
  ],
  [
    'notifications',
    versions({
      ejs: ['3.1.6'],
      'only-one': ['1.0.0'],
      everywhere: ['2.0.0'],
      'not-advisory': ['2.0.0'],
    }),
  ],
];

describe('every OWASP category has a scenario', () => {
  test('the scenarios which cover a category are the entries which carry it, and an entry without an API category adds none', () => {
    const covered = coveredIn([
      entry('ONE-001', 'A03', 'API3'),
      entry('TWO-002', 'A03'),
      entry('THR-003', 'A01', 'API3'),
    ]);
    expect(covered.top10.get('A03')).toEqual(['ONE-001', 'TWO-002']);
    expect([...covered.api.keys()]).toEqual(['API3']);
    expect(covered.api.get('API3')).toEqual(['ONE-001', 'THR-003']);
  });

  test("A06 is the pins' category: missing without a pin named, covered with one", () => {
    const covered = coveredIn(entries);
    expect(missingCategories(covered, [])).toEqual([PINS_CATEGORY]);
    expect(missingCategories(covered, [PINS[0]])).toEqual([]);
  });

  test('a category no entry carries is named, in each list', () => {
    const covered = coveredIn(
      entries.filter(
        (one) => one.owasp.top10 !== 'A03' && one.owasp.api !== 'API7',
      ),
    );
    expect(missingCategories(covered, PINS)).toEqual(['A03', 'API7']);
  });
});

describe('a library of the tree, version by version', () => {
  const library = {
    path: '/repo/libs/internal-auth',
    dependencies: { jsonwebtoken: { version: '9.0.3' } },
  };
  const tree = new Map([
    ['/repo/libs/internal-auth', library],
    [
      '/repo/libs/circular',
      {
        path: '/repo/libs/circular',
        dependencies: {
          loop: { version: 'link:../circular', path: '/repo/libs/circular' },
        },
      },
    ],
  ]);

  test('a dependency which is a link to a library of the repository is followed, once', () => {
    const project = {
      path: '/repo/apps/accounts',
      dependencies: {
        jsonwebtoken: { version: '8.5.1' },
        auth: {
          version: 'link:../../libs/internal-auth',
          path: library.path,
          deduped: true,
        },
        loop: {
          version: 'link:../../libs/circular',
          path: '/repo/libs/circular',
        },
        gone: { version: 'link:../../libs/gone', path: '/repo/libs/gone' },
      },
    };
    const held = versionsIn(project, tree);
    expect([...(held.get('jsonwebtoken') ?? [])].sort()).toEqual([
      '8.5.1',
      '9.0.3',
    ]);
    expect(held.has('auth')).toBe(false);
    expect(held.has('loop')).toBe(false);
    expect(held.has('gone')).toBe(false);
  });

  test('the versions below a dependency are walked too', () => {
    const held = versionsIn(
      {
        path: '/repo/apps/x',
        dependencies: {
          apollo: {
            version: '1.0.0',
            dependencies: { uuid: { version: '9.0.1' } },
          },
        },
      },
      new Map(),
    );
    expect([...(held.get('uuid') ?? [])]).toEqual(['9.0.1']);
  });
});

describe('a library vulnerable in one workspace and patched in another', () => {
  test('is named with the workspace which holds it vulnerable and the others which hold it', () => {
    const twins = twinsIn(byWorkspace, vulnerable);
    expect(twins.map((one) => one.name)).toEqual(['ejs']);
    expect(twins[0].weak).toEqual(['notifications']);
    expect(twins[0].held).toEqual({
      accounts: '3.1.10',
      notifications: '3.1.6',
    });
  });

  test('is not named at one version everywhere, nor vulnerable everywhere, nor patched in the one workspace only', () => {
    const names = twinsIn(byWorkspace, vulnerable).map((one) => one.name);
    expect(names).not.toContain('only-one');
    expect(names).not.toContain('everywhere');
    expect(names).not.toContain('within-one');
    expect(names).not.toContain('not-advisory');
  });
});

describe('the command', () => {
  let root = '';
  const write = (file: string, content: unknown) => {
    const target = path.join(root, file);
    mkdirSync(path.dirname(target), { recursive: true });
    writeFileSync(
      target,
      typeof content === 'string'
        ? content
        : `${JSON.stringify(content, null, 2)}\n`,
    );
  };
  // A workspace of the fake tree: its directory exists, as a real one's does.
  const project = (workspace: string, held: Record<string, string>) => {
    const directory = path.join(root, 'apps', workspace);
    mkdirSync(directory, { recursive: true });
    return {
      path: directory,
      dependencies: Object.fromEntries(
        Object.entries(held).map(([name, version]) => [name, { version }]),
      ),
    };
  };
  const advisory = (module_name: string, version: string) => ({
    module_name,
    findings: [{ version }],
  });
  // Four libraries which accounts holds vulnerable and the three others patched.
  const fourTwins = (names: string[]) => [
    project(
      'accounts',
      Object.fromEntries(names.map((name) => [name, '1.0.0'])),
    ),
    project(
      'gateway',
      Object.fromEntries(names.map((name) => [name, '2.0.0'])),
    ),
    project(
      'trading',
      Object.fromEntries(names.map((name) => [name, '2.0.0'])),
    ),
    project(
      'notifications',
      Object.fromEntries(names.map((name) => [name, '2.0.0'])),
    ),
  ];
  const FOUR = ['a', 'b', 'c', 'd'];
  const advisories = FOUR.map((name) => advisory(name, '1.0.0'));

  afterEach(() => {
    if (root) {
      rmSync(root, { recursive: true, force: true });
      root = '';
    }
  });

  test('passes when every category has a scenario, the pins are named and four libraries stand at two versions', async () => {
    root = mkdtempSync(path.join(tmpdir(), 'coverage-'));
    write('catalog/catalog.json', entries);
    write('tests/expected-audit.json', { advisories });
    write('docs/vulnerabilities/dependencies.md', PINS.join('\n'));
    const { problems, summary } = await checkCoverage({
      root,
      list: async () => fourTwins(FOUR),
    });
    expect(problems).toEqual([]);
    expect(summary).toContain(`${PINS_CATEGORY} the eight pins`);
    expect(summary).toContain('SC7: 4 libraries');
  });

  test('names a pin the page does not name, a category without a scenario, a workspace missing from the tree, and a shortfall under four', async () => {
    root = mkdtempSync(path.join(tmpdir(), 'coverage-'));
    write(
      'catalog/catalog.json',
      entries.filter((one) => one.owasp.top10 !== 'A03'),
    );
    write('tests/expected-audit.json', { advisories });
    write('docs/vulnerabilities/dependencies.md', PINS.slice(1).join('\n'));
    const tree = fourTwins(FOUR.slice(0, 3)).filter(
      (one) => !one.path.endsWith('notifications'),
    );
    const { problems } = await checkCoverage({ root, list: async () => tree });
    expect(problems).toEqual([
      'docs/vulnerabilities/dependencies.md does not name SCA-001',
      'SC4: no scenario covers OWASP A03',
      'SC7: the tree has no workspace at apps/notifications',
      `SC7: 3 libraries at a vulnerable version in one workspace and a patched one in another; ${MINIMUM_TWINS} required`,
    ]);
  });

  test('the committed repository is covered', async () => {
    const { problems, twins } = await checkCoverage();
    expect(problems).toEqual([]);
    expect(twins.length).toBeGreaterThanOrEqual(MINIMUM_TWINS);
  });
});
