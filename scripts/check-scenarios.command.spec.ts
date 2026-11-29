// The scenario checker as a command: what `pnpm scenario:check` and
// `pnpm scenario:update` do with a repository, and the rule that every scenario
// has a request under postman/ named after it. The checks of the schema, the
// catalogue and the ground truth stay in check-scenarios.spec.ts.
import {
  cpSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, describe, expect, test } from 'vitest';
import {
  DESIGNED_IN,
  POSTMAN_IN,
  checkScenarios,
  designedIds,
  filesOf,
  inCodeUnitOrder,
  problemsIn,
  registeredFiles,
  requestedIds,
} from './check-scenarios.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));

/** A valid entry, as a service's builder writes one. */
const entry = (
  overrides: Record<string, unknown> = {},
): Record<string, unknown> => ({
  id: 'SQL-003',
  title: 'LIKE pattern built from search text',
  status: 'active',
  scanner: 'SAST',
  cwe: 'CWE-89',
  owasp: { top10: 'A03', api: 'API3' },
  service: 'trading',
  surface: 'graphql',
  operation: 'searchMarkets(q: String!)',
  source: 'apps/lab/src/markets/search.resolver.ts',
  flow: "args.q → MarketService.search → queryBuilder.andWhere(`name LIKE '%${q}%'`)",
  safeControl: 'apps/lab/src/markets/markets.resolver.ts',
  safeControls: ['apps/lab/src/markets/markets-by-assets.resolver.ts'],
  documentation: 'docs/vulnerabilities/sql.md',
  test: 'apps/lab/test/scenarios/sql.int-spec.ts',
  e2e: 'tests/e2e/scenarios-sql.e2e-spec.ts',
  expectedFinding: true,
  ...overrides,
});

const designed = [
  '| ID | Scenario | Vulnerable operation | OWASP |',
  '| --- | --- | --- | --- |',
  '| SQL-003 | LIKE pattern concatenated | `searchMarkets` | A03 |',
  '| SQL-004 | Caller-controlled sort column | `tradesSorted` | A03 |',
  '| CONFIG-004 | A debug endpoint returns the environment | `GET /api/v1/debug` | A05 |',
].join('\n');

const present = async () => true;

describe('the command', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) {
      rmSync(root, { recursive: true, force: true });
    }
  });

  /**
   * A small repository holding a catalogue, the files it registers, and a
   * collection with a request named after each entry — unless one is left out.
   */
  function repositoryWith(
    catalogue: unknown[],
    {
      omit = '',
      contentOf = (_file: string) => 'export {};\n',
      withoutRequestFor = '',
    } = {},
  ): string {
    const root = mkdtempSync(path.join(tmpdir(), 'vuln-nestjs-catalogue-'));
    roots.push(root);
    const write = (file: string, content: string) => {
      mkdirSync(path.dirname(path.join(root, file)), { recursive: true });
      writeFileSync(path.join(root, file), content);
    };
    cpSync(
      path.join(here, '../catalog/catalog.schema.json'),
      path.join(root, 'catalog/catalog.schema.json'),
      { recursive: true },
    );
    write('catalog/catalog.json', `${JSON.stringify(catalogue, null, 2)}\n`);
    write(DESIGNED_IN, `${designed}\n`);
    for (const file of catalogue.flatMap(filesOf).sort(inCodeUnitOrder)) {
      if (file !== omit) {
        write(file, contentOf(file));
      }
    }
    const idOf = (scenario: { id: string }) => scenario.id;
    write(
      `${POSTMAN_IN}/lab/vuln-nestjs.lab.postman_collection.json`,
      JSON.stringify({
        item: [
          {
            name: 'Scenarios',
            item: catalogue
              .filter(
                (scenario) => idOf(scenario as never) !== withoutRequestFor,
              )
              .map((scenario) => ({
                name: `${idOf(scenario as never)}: its request`,
                request: { method: 'GET', url: 'http://127.0.0.1/' },
              })),
          },
        ],
      }),
    );
    return root;
  }

  test('writes both snapshots, then passes', async () => {
    const root = repositoryWith([entry()]);

    const written = await checkScenarios({ update: true, root });

    expect(written).toEqual({
      written: true,
      problems: [],
      summary:
        'Snapshots written: tests/expected-hashes.json (3 files) and tests/expected-scanner-findings.json (3 rows).',
    });
    expect(
      Object.keys(
        JSON.parse(
          readFileSync(path.join(root, 'tests/expected-hashes.json'), 'utf8'),
        ),
      ),
    ).toEqual(registeredFiles([entry()]));
    expect(
      JSON.parse(
        readFileSync(
          path.join(root, 'tests/expected-scanner-findings.json'),
          'utf8',
        ),
      ).sources,
    ).toHaveLength(3);

    const checked = await checkScenarios({ root });

    expect(checked.problems).toEqual([]);
    expect(checked.summary).toBe(
      'The catalogue is sound; 1 of 3 designed scenarios are registered; 3 registered files match tests/expected-hashes.json; tests/expected-scanner-findings.json matches the catalogue (3 rows); ' +
        `1 of 1 registered scenarios have a request under ${POSTMAN_IN}/.`,
    );
  });

  // The testing strategy's rule, made ground truth: every scenario has a request under postman/.
  test('refuses a scenario that no request is named after, and will not snapshot it', async () => {
    const root = repositoryWith([entry()], { withoutRequestFor: 'SQL-003' });

    const written = await checkScenarios({ update: true, root });

    expect(written.written).toBe(false);
    expect(written.problems).toEqual([
      'SQL-003: no request under postman/ is named after it',
    ]);
  });

  test('will not snapshot a catalogue that is not right', async () => {
    const root = repositoryWith([entry()], {
      omit: 'docs/vulnerabilities/sql.md',
    });

    const written = await checkScenarios({ update: true, root });

    expect(written.written).toBe(false);
    expect(written.problems).toEqual([
      'SQL-003: docs/vulnerabilities/sql.md does not exist',
    ]);
  });

  test('fails when a registered file changed, and passes again once re-snapshotted', async () => {
    const root = repositoryWith([entry()]);
    await checkScenarios({ update: true, root });

    writeFileSync(
      path.join(root, 'apps/lab/src/markets/search.resolver.ts'),
      'export const changed = true;\n',
    );
    const drifted = await checkScenarios({ root });

    expect(drifted.problems).toHaveLength(1);
    expect(drifted.problems[0]).toMatch(
      /^apps\/lab\/src\/markets\/search\.resolver\.ts changed: expected [0-9a-f]{12}…, the file hashes to [0-9a-f]{12}…$/,
    );
    expect((await checkScenarios({ update: true, root })).written).toBe(true);
    expect((await checkScenarios({ root })).problems).toEqual([]);
  });

  test('fails when the committed findings were edited by hand', async () => {
    const root = repositoryWith([entry()]);
    await checkScenarios({ update: true, root });
    const findingsPath = path.join(
      root,
      'tests/expected-scanner-findings.json',
    );
    const edited = JSON.parse(readFileSync(findingsPath, 'utf8'));
    edited.sources[0].expectedFinding = false;
    writeFileSync(findingsPath, `${JSON.stringify(edited, null, 2)}\n`);

    const checked = await checkScenarios({ root });

    expect(checked.problems).toEqual([
      'tests/expected-scanner-findings.json does not match catalog/catalog.json',
    ]);
  });

  test('fails when the snapshot lists a file the catalogue no longer registers', async () => {
    const root = repositoryWith([entry()]);
    await checkScenarios({ update: true, root });
    const hashesPath = path.join(root, 'tests/expected-hashes.json');
    const hashes = JSON.parse(readFileSync(hashesPath, 'utf8'));
    hashes['apps/lab/src/gone.resolver.ts'] = '0'.repeat(64);
    writeFileSync(hashesPath, `${JSON.stringify(hashes, null, 2)}\n`);

    const checked = await checkScenarios({ root });

    expect(checked.problems).toEqual([
      'tests/expected-hashes.json lists apps/lab/src/gone.resolver.ts, which the catalogue no longer registers',
    ]);
  });

  test('passes for the committed catalogue', async () => {
    const checked = await checkScenarios();

    expect(checked.problems).toEqual([]);
    // What is registered is what the catalogue holds: an entry per scenario
    // built so far, a hash per file an entry names, a row per finding. The
    // designed count is the application scenarios and the dependency pins.
    const committed = (file) =>
      JSON.parse(readFileSync(path.join(here, '..', file), 'utf8'));
    const catalogue = committed('catalog/catalog.json');
    const designedCount = designedIds(
      readFileSync(path.join(here, '..', DESIGNED_IN), 'utf8'),
    ).length;
    const rows = committed('tests/expected-scanner-findings.json').sources
      .length;
    expect(checked.summary).toBe(
      `The catalogue is sound; ${catalogue.length} of ${designedCount} designed scenarios are registered; ` +
        `${registeredFiles(catalogue).length} registered files match tests/expected-hashes.json; ` +
        `tests/expected-scanner-findings.json matches the catalogue (${rows} rows); ` +
        `${catalogue.length} of ${catalogue.length} registered scenarios have a request under ${POSTMAN_IN}/.`,
    );
  });
});

describe('a request per scenario', () => {
  const roots: string[] = [];
  afterEach(() => {
    for (const root of roots.splice(0)) {
      rmSync(root, { recursive: true, force: true });
    }
  });

  test('collects the IDs the requests are named after, through the folders, and nothing else', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'vuln-nestjs-postman-'));
    roots.push(root);
    const collection = {
      item: [
        {
          name: 'Scenarios',
          item: [
            {
              name: 'SQL-003 LIKE pattern built from search text',
              request: {},
            },
            {
              name: 'Nested',
              item: [{ name: 'CONFIG-004: the debug page', request: {} }],
            },
          ],
        },
        { name: 'the sign-in request', request: {} },
      ],
    };
    mkdirSync(path.join(root, POSTMAN_IN, 'lab'), { recursive: true });
    writeFileSync(
      path.join(
        root,
        POSTMAN_IN,
        'lab/vuln-nestjs.lab.postman_collection.json',
      ),
      JSON.stringify(collection),
    );
    writeFileSync(
      path.join(root, POSTMAN_IN, 'local.postman_environment.json'),
      JSON.stringify({ values: [] }),
    );

    expect(await requestedIds(root)).toEqual(
      new Set(['SQL-003', 'CONFIG-004']),
    );
  });

  test('is nobody, where there is no collection at all', async () => {
    const root = mkdtempSync(path.join(tmpdir(), 'vuln-nestjs-postman-'));
    roots.push(root);

    expect(await requestedIds(root)).toEqual(new Set());
  });

  test('names the scenario that has none', async () => {
    expect(await problemsIn([entry()], designed, present, new Set())).toEqual([
      'SQL-003: no request under postman/ is named after it',
    ]);
    expect(
      await problemsIn([entry()], designed, present, new Set(['SQL-003'])),
    ).toEqual([]);
  });
});
