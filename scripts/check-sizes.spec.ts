import { describe, expect, test } from 'vitest';
import {
  LIMIT,
  isCounted,
  linesOf,
  longestOf,
  oversized,
} from './check-sizes.mjs';

/** `count` lines of text, each ending in a newline, as a file on disk does. */
const textOfLines = (count: number) =>
  `${Array.from<string>({ length: count }, () => 'a line').join('\n')}\n`;

describe('the line of a file', () => {
  test('a file of one line less than the line passes', () => {
    expect(oversized({ 'apps/svc/one.ts': textOfLines(LIMIT - 1) })).toEqual(
      [],
    );
  });

  test('a file of exactly the line fails, and is named with its count', () => {
    expect(oversized({ 'apps/svc/one.ts': textOfLines(LIMIT) })).toEqual([
      { file: 'apps/svc/one.ts', lines: LIMIT },
    ]);
  });

  test('a file without a final newline counts its lines the same', () => {
    expect(linesOf(textOfLines(LIMIT).replace(/\n$/, ''))).toBe(LIMIT);
  });
});

describe('what is counted', () => {
  test('a vendored skill document is not counted', () => {
    expect(isCounted('.agents/skills/doc-check/SKILL.md')).toBe(false);
  });

  test('a file of data is not counted', () => {
    expect(isCounted('catalog/catalog.json')).toBe(false);
    expect(isCounted('postman/vcx.environment.json')).toBe(false);
    expect(isCounted('tests/expected-hashes.json')).toBe(false);
  });

  test('a document and a code file are counted', () => {
    expect(isCounted('docs/vulnerabilities/README.md')).toBe(true);
    expect(isCounted('apps/svc/main.ts')).toBe(true);
    expect(isCounted('scripts/start.mjs')).toBe(true);
    expect(isCounted('scripts/relay.cjs')).toBe(true);
  });
});

describe('the longest', () => {
  test('the longest of each kind is named, with its count', () => {
    const files = {
      'docs/one.md': textOfLines(120),
      'docs/two.md': textOfLines(321),
      'apps/svc/one.ts': textOfLines(300),
      'apps/svc/two.ts': textOfLines(45),
      'catalog/catalog.json': textOfLines(999),
      '.agents/skills/x/SKILL.md': textOfLines(888),
    };
    expect(longestOf(files)).toEqual([
      { kind: 'document', file: 'docs/two.md', lines: 321 },
      { kind: 'code file', file: 'apps/svc/one.ts', lines: 300 },
    ]);
  });
});
