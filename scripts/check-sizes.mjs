// File sizes: every document and every code file of the repository stays under
// the line AGENTS.md names. Fails naming each tracked file of LIMIT lines or
// more; passes naming the longest of each kind and their counts.
//
// Documents are `.md` outside `.agents/` (the vendored skills are not ours);
// code files are `.ts`, `.mts`, `.js`, `.mjs` and `.cjs`. Files of data — the
// catalogue, the snapshots, the Postman environment — are not counted: their
// length is written by a tool, not chosen by a person.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

export const LIMIT = 400;

/** A document of the repository, or a code file of it. */
export const isCounted = (file) =>
  (!file.startsWith('.agents/') && file.endsWith('.md')) ||
  /\.(?:ts|mts|js|mjs|cjs)$/.test(file);

/** The lines of a file's text, with or without a final newline. */
export const linesOf = (text) =>
  text.split('\n').length - (text.endsWith('\n') ? 1 : 0);

/** The counted files at or over the limit, each with its count. */
export function oversized(files, limit = LIMIT) {
  return Object.entries(files)
    .filter(([file]) => isCounted(file))
    .map(([file, text]) => ({ file, lines: linesOf(text) }))
    .filter(({ lines }) => lines >= limit);
}

/** The longest counted file of each kind, with its count. */
export function longestOf(files) {
  const counted = Object.entries(files)
    .filter(([file]) => isCounted(file))
    .map(([file, text]) => ({ file, lines: linesOf(text) }));
  const longestOfKind = (kind) =>
    counted
      .filter(({ file }) =>
        kind === 'document' ? file.endsWith('.md') : !file.endsWith('.md'),
      )
      .reduce(
        (longest, entry) => (entry.lines > longest.lines ? entry : longest),
        {
          file: '(none)',
          lines: 0,
        },
      );
  const document = longestOfKind('document');
  const codeFile = longestOfKind('code file');
  return [
    { kind: 'document', file: document.file, lines: document.lines },
    { kind: 'code file', file: codeFile.file, lines: codeFile.lines },
  ];
}

/** The tracked files of the repository, read from the repository root. */
export function trackedFiles(cwd = undefined) {
  const listing = execSync('git ls-files', { cwd, encoding: 'utf8' });
  const files = {};
  for (const file of listing.split('\n').filter(Boolean)) {
    files[file] = readFileSync(file, { encoding: 'utf8' });
  }
  return files;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const files = trackedFiles();
  const over = oversized(files);
  if (over.length > 0) {
    for (const { file, lines } of over) {
      console.error(`${file}: ${lines} lines — the line is under ${LIMIT}`);
    }
    console.error(`FAIL: ${over.length} file(s) of ${LIMIT} lines or more`);
    process.exitCode = 1;
  } else {
    const [document, codeFile] = longestOf(files);
    const documents = Object.keys(files).filter(
      (file) => isCounted(file) && file.endsWith('.md'),
    ).length;
    const codeFiles = Object.keys(files).filter(
      (file) => isCounted(file) && !file.endsWith('.md'),
    ).length;
    console.log(
      `PASS: ${documents} documents and ${codeFiles} code files, all under ${LIMIT} lines`,
    );
    console.log(
      `  longest document: ${document.file} (${document.lines} lines)`,
    );
    console.log(
      `  longest code file: ${codeFile.file} (${codeFile.lines} lines)`,
    );
  }
}
