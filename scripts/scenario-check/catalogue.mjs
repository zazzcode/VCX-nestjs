// The catalogue as a catalogue: the counterparts and files of an entry, the IDs
// designed in the catalogue document, what is wrong beyond an entry's shape, and
// every file the catalogue registers.

/** In the order of the code units: one fixed order for paths and identifiers. */
export const inCodeUnitOrder = (first, second) =>
  first < second ? -1 : first > second ? 1 : 0;

/** Where the scenario IDs are designed. An ID can be registered only if it is designed here. */
export const DESIGNED_IN = '.zazz/project/scenario-catalog.md';

/** Where the Postman collections are: a folder per service, holding that service's collection. */
export const POSTMAN_IN = 'postman';

/** A scenario ID at the start of a table row. */
const DESIGN_ID = /^\| ([A-Z]+-[0-9]{3}) \|/gm;

/**
 * What the name of an application file must not say. Which operation is which
 * lives in the catalogue; a name in the code would give the answer to a scanner.
 */
const TELLING_NAME = /vuln|unsafe|safe/i;

/**
 * The protected counterparts of an entry, in order, each once: an entry may
 * name one file as both `safeControl` and in `safeControls`, and it is one
 * counterpart — one file to hash, one row for a scanner to leave alone.
 */
export const counterpartsOf = (entry) => [
  ...new Set([
    ...(entry.safeControl ? [entry.safeControl] : []),
    ...(entry.safeControls ?? []),
  ]),
];

/** Every file that must exist for an entry: its own, its counterparts', its documentation, its test and its end-to-end test. */
export const filesOf = (entry) => [
  entry.source,
  ...counterpartsOf(entry),
  entry.documentation,
  entry.test,
  entry.e2e,
];

/**
 * The scenario IDs designed in the catalogue document, each once, in the order they appear.
 *
 * @param {string} designed The text of the document.
 */
export function designedIds(designed) {
  return [
    ...new Set([...designed.matchAll(DESIGN_ID)].map((match) => match[1])),
  ];
}

/**
 * What is wrong with the catalogue beyond its shape: an ID used twice, an ID
 * nobody designed, a weakness registered without a protected counterpart or a
 * hardened value, a registered file that does not exist, an application file
 * whose name says what it is — and, when the requested IDs are given, a
 * scenario with no request named after it.
 *
 * @param {Record<string, any>[]} catalogue
 * @param {string} designed The text the scenario IDs are designed in.
 * @param {(file: string) => Promise<boolean>} exists
 * @param {Set<string>} [requested] The IDs a request under `postman/` is named after.
 * @returns {Promise<string[]>}
 */
export async function problemsIn(catalogue, designed, exists, requested) {
  const problems = [];
  const designedOnce = new Set(designedIds(designed));
  const seen = new Set();

  for (const entry of catalogue) {
    const { id } = entry;
    if (seen.has(id)) {
      problems.push(`${id}: two entries carry this ID`);
    }
    seen.add(id);
    if (!designedOnce.has(id)) {
      problems.push(`${id}: not designed in ${DESIGNED_IN}`);
    }
    if (requested !== undefined && !requested.has(id)) {
      problems.push(`${id}: no request under ${POSTMAN_IN}/ is named after it`);
    }
    // A weakness is never registered alone: it has a protected counterpart, or, being a setting, a hardened value.
    // A dependency version has neither: nothing else in the lab can carry the same library.
    if (
      counterpartsOf(entry).length === 0 &&
      entry.surface !== 'setting' &&
      entry.surface !== 'dependency'
    ) {
      problems.push(`${id}: no protected counterpart`);
    }
    if (entry.surface === 'setting' && entry.hardenedValue === undefined) {
      problems.push(
        `${id}: a setting has no counterpart, so it needs its hardened value`,
      );
    }

    for (const file of filesOf(entry)) {
      if (!(await exists(file))) {
        problems.push(`${id}: ${file} does not exist`);
      }
    }
    for (const file of [entry.source, ...counterpartsOf(entry)]) {
      if (file.split('/').some((segment) => TELLING_NAME.test(segment))) {
        problems.push(
          `${id}: ${file} says in its name what it is. Names in code are neutral`,
        );
      }
    }
  }
  return [...new Set(problems)];
}

/** Every file the catalogue registers, once, in order. */
export function registeredFiles(catalogue) {
  return [
    ...new Set(
      catalogue.flatMap((entry) => [entry.source, ...counterpartsOf(entry)]),
    ),
  ].sort(inCodeUnitOrder);
}
