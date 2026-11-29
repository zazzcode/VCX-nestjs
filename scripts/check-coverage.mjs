// Two success criteria of the project plan as one command:
//
//   SC4  Every OWASP Top 10 (2021) category and every OWASP API Security Top 10
//        (2023) category has a scenario. The catalogue's entries carry `owasp.top10`
//        and `owasp.api`. A06 is carried by the eight dependency pins alone, which
//        are not entries of the catalogue: PINS names them, and the command checks
//        that the page of the pins names each.
//   SC7  Libraries at a vulnerable version in one workspace and at a patched version
//        in another. The versions are what pnpm resolves in an installed tree; a
//        library of the repository is a link in that tree, and the walk follows it.
//
// Usage: node scripts/check-coverage.mjs (pnpm coverage:check), from an installed tree.
import { execFile } from 'node:child_process';
import { realpathSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { promisify } from 'node:util';

const here = path.dirname(fileURLToPath(import.meta.url));
export const repositoryRoot = path.resolve(here, '..');
export const CATALOGUE = 'catalog/catalog.json';
export const SNAPSHOT = 'tests/expected-audit.json';
export const PINS_IN = 'docs/vulnerabilities/dependencies.md';

/** The OWASP Top 10 (2021). */
export const TOP_10 = Object.freeze([
  'A01',
  'A02',
  'A03',
  'A04',
  'A05',
  'A06',
  'A07',
  'A08',
  'A09',
  'A10',
]);

/** The OWASP API Security Top 10 (2023). */
export const API_TOP_10 = Object.freeze([
  'API1',
  'API2',
  'API3',
  'API4',
  'API5',
  'API6',
  'API7',
  'API8',
  'API9',
  'API10',
]);

/** The eight dependency pins: scenarios which are not entries of the catalogue. */
export const PINS = Object.freeze([
  'SCA-001',
  'SCA-002',
  'SCA-003',
  'SCA-004',
  'SCA-005',
  'SCA-006',
  'SCA-007',
  'SCA-008',
]);

/** The one category the pins cover. */
export const PINS_CATEGORY = 'A06';

/** The workspaces SC7 compares. A library of the repository is reached through them. */
export const WORKSPACES = Object.freeze([
  'accounts',
  'gateway',
  'trading',
  'notifications',
]);

/** SC7 says "at least four". */
export const MINIMUM_TWINS = 4;

const inCodeUnitOrder = (first, second) =>
  first < second ? -1 : first > second ? 1 : 0;

/**
 * The scenario which covers each category, by the catalogue's `owasp` fields.
 *
 * @param {Record<string, unknown>[]} entries
 * @returns {{ top10: Map<string, string[]>, api: Map<string, string[]> }}
 */
export function coveredIn(entries) {
  const covered = { top10: new Map(), api: new Map() };
  for (const entry of entries) {
    for (const list of ['top10', 'api']) {
      const category = entry.owasp?.[list];
      if (typeof category === 'string') {
        covered[list].set(category, [
          ...(covered[list].get(category) ?? []),
          String(entry.id),
        ]);
      }
    }
  }
  return covered;
}

/**
 * The categories no scenario covers. The pins' category is covered when a pin is named.
 *
 * @param {{ top10: Map<string, string[]>, api: Map<string, string[]> }} covered
 * @param {string[]} pins
 * @returns {string[]}
 */
export function missingCategories(covered, pins) {
  const missing = [];
  for (const category of TOP_10) {
    const byPins = category === PINS_CATEGORY && pins.length > 0;
    if (!covered.top10.has(category) && !byPins) {
      missing.push(category);
    }
  }
  for (const category of API_TOP_10) {
    if (!covered.api.has(category)) {
      missing.push(category);
    }
  }
  return missing;
}

/**
 * Every version the audit snapshot holds an advisory for, by module.
 *
 * @param {Record<string, unknown>[]} advisories
 * @returns {Map<string, Set<string>>}
 */
export function vulnerableVersions(advisories) {
  const byModule = new Map();
  for (const advisory of advisories) {
    const versions = byModule.get(advisory.module_name) ?? new Set();
    for (const finding of advisory.findings ?? []) {
      versions.add(finding.version);
    }
    byModule.set(advisory.module_name, versions);
  }
  return byModule;
}

/**
 * The versions a project of the tree holds, by library. A dependency whose version is
 * a link is a library of the repository: it is followed to its own project, once.
 *
 * @param {{ path: string, dependencies?: Record<string, Record<string, unknown>> }} project
 * @param {Map<string, { path: string, dependencies?: Record<string, Record<string, unknown>> }>} byPath
 * @returns {Map<string, Set<string>>}
 */
export function versionsIn(project, byPath) {
  const byLibrary = new Map();
  const followed = new Set([project.path]);
  const walk = (dependencies) => {
    for (const [name, dependency] of Object.entries(dependencies ?? {})) {
      const linked = String(dependency.version ?? '').startsWith('link:');
      const target = linked ? byPath.get(dependency.path) : undefined;
      if (linked) {
        if (target && !followed.has(target.path)) {
          followed.add(target.path);
          walk(target.dependencies);
        }
        continue;
      }
      if (typeof dependency.version !== 'string') {
        continue;
      }
      byLibrary.set(
        name,
        new Set([...(byLibrary.get(name) ?? []), dependency.version]),
      );
      walk(dependency.dependencies);
    }
  };
  walk(project.dependencies);
  return byLibrary;
}

/**
 * The libraries one workspace holds at a vulnerable version and another workspace at a
 * version which is not.
 *
 * @param {[string, Map<string, Set<string>>][]} versionsByWorkspace
 * @param {Map<string, Set<string>>} vulnerable
 * @returns {{ name: string, held: Record<string, string>, weak: string[] }[]}
 */
export function twinsIn(versionsByWorkspace, vulnerable) {
  const names = [
    ...new Set(
      versionsByWorkspace.flatMap(([, byLibrary]) => [...byLibrary.keys()]),
    ),
  ].sort(inCodeUnitOrder);
  const twins = [];
  for (const name of names) {
    const isWeak = (version) => vulnerable.get(name)?.has(version) ?? false;
    const held = {};
    const weak = [];
    let patchedElsewhere = false;
    versionsByWorkspace.forEach(([workspace, byLibrary], index) => {
      const versions = [...(byLibrary.get(name) ?? [])].sort();
      if (versions.length === 0) {
        return;
      }
      held[workspace] = versions.join(', ');
      if (versions.some(isWeak)) {
        weak.push(workspace);
        versionsByWorkspace.forEach(([, otherLibraries], otherIndex) => {
          if (otherIndex !== index) {
            const patched = [...(otherLibraries.get(name) ?? [])].some(
              (version) => !isWeak(version),
            );
            patchedElsewhere = patchedElsewhere || patched;
          }
        });
      }
    });
    if (weak.length > 0 && patchedElsewhere) {
      twins.push({ name, held, weak });
    }
  }
  return twins;
}

/**
 * What pnpm resolves in the installed tree, every workspace with the whole of its dependencies.
 *
 * @param {string} root
 * @returns {Promise<Record<string, unknown>[]>}
 */
export async function listTree(root = repositoryRoot) {
  const { stdout } = await promisify(execFile)(
    'pnpm',
    ['-r', 'list', '--depth', 'Infinity', '--json'],
    { cwd: root, maxBuffer: 64 * 1024 * 1024 },
  );
  return JSON.parse(stdout);
}

const firstOf = (covered, list, category) =>
  [...(covered[list].get(category) ?? [])].sort(inCodeUnitOrder)[0];

/**
 * Both criteria, with what covers each category and which libraries stand at two versions.
 *
 * @param {{ root?: string, list?: (root: string) => Promise<Record<string, unknown>[]> }} options
 */
export async function checkCoverage({
  root = repositoryRoot,
  list = listTree,
} = {}) {
  const problems = [];
  const catalogue = JSON.parse(
    await readFile(path.join(root, CATALOGUE), 'utf8'),
  );
  const entries = Array.isArray(catalogue) ? catalogue : [];
  const snapshot = JSON.parse(
    await readFile(path.join(root, SNAPSHOT), 'utf8'),
  );
  const pinsPage = await readFile(path.join(root, PINS_IN), 'utf8');
  const pins = PINS.filter((id) => pinsPage.includes(id));
  if (pins.length !== PINS.length) {
    problems.push(
      `${PINS_IN} does not name ${PINS.filter((id) => !pins.includes(id)).join(', ')}`,
    );
  }

  const covered = coveredIn(entries);
  const missing = missingCategories(covered, pins);
  for (const category of missing) {
    problems.push(`SC4: no scenario covers OWASP ${category}`);
  }

  const projects = await list(root);
  const byPath = new Map(projects.map((project) => [project.path, project]));
  const sameDirectory = (one, other) => {
    try {
      return realpathSync(one) === realpathSync(other);
    } catch {
      return false;
    }
  };
  const versionsByWorkspace = [];
  for (const workspace of WORKSPACES) {
    const directory = path.join(root, 'apps', workspace);
    const project = projects.find((one) => sameDirectory(one.path, directory));
    if (!project) {
      problems.push(`SC7: the tree has no workspace at apps/${workspace}`);
      continue;
    }
    versionsByWorkspace.push([workspace, versionsIn(project, byPath)]);
  }
  const twins = twinsIn(
    versionsByWorkspace,
    vulnerableVersions(Object.values(snapshot.advisories ?? {})),
  );
  if (twins.length < MINIMUM_TWINS) {
    problems.push(
      `SC7: ${twins.length} libraries at a vulnerable version in one workspace and a patched one in another; ${MINIMUM_TWINS} required`,
    );
  }

  const categoryLine = (list, categories) =>
    categories
      .map((category) =>
        category === PINS_CATEGORY && !covered[list].has(category)
          ? `${category} the eight pins`
          : `${category} ${firstOf(covered, list, category)}`,
      )
      .join(', ');
  const twinLine = ({ name, held, weak }) =>
    `${name} (${Object.entries(held)
      .map(([workspace, versions]) =>
        weak.includes(workspace)
          ? `${workspace} ${versions}, vulnerable`
          : `${workspace} ${versions}`,
      )
      .join('; ')})`;
  return {
    problems,
    covered,
    pins,
    twins,
    summary:
      `SC4: ${TOP_10.length - missing.filter((category) => TOP_10.includes(category)).length} of ${TOP_10.length} OWASP Top 10 categories and ` +
      `${API_TOP_10.length - missing.filter((category) => API_TOP_10.includes(category)).length} of ${API_TOP_10.length} API Security Top 10 categories have a scenario — ` +
      `${categoryLine('top10', TOP_10)}; ${categoryLine('api', API_TOP_10)}. ` +
      `SC7: ${twins.length} libraries at a vulnerable version in one workspace and a patched one in another, ${MINIMUM_TWINS} required — ` +
      `${twins.map(twinLine).join('; ')}.`,
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  checkCoverage()
    .then(({ problems, summary }) => {
      if (problems.length > 0) {
        console.error(
          `FAIL: the coverage the project plan promises is not there:\n  ${problems.join('\n  ')}`,
        );
        process.exit(1);
      }
      console.log(`PASS: ${summary}`);
    })
    .catch((error) => {
      console.error(`FAIL: ${error.message}`);
      process.exit(1);
    });
}
