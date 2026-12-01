// A request per scenario: every scenario registered has a request named after
// it under postman/, or the catalogue is not right.
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { POSTMAN_IN } from './catalogue.mjs';

/** A scenario ID at the start of a request's name. */
const REQUEST_ID = /^([A-Z]+-[0-9]{3})\b/;

/** Every request of a collection, under whatever folders it holds them. */
export function requestsIn(items) {
  return items.flatMap((item) =>
    item.request === undefined ? requestsIn(item.item ?? []) : [item],
  );
}

/**
 * The scenario IDs that a request under `postman/` is named after, each once:
 * a request whose name begins with an ID, in any collection, under whatever
 * folder the collection holds it.
 *
 * @param {string} root
 * @returns {Promise<Set<string>>}
 */
export async function requestedIds(root) {
  const folder = path.join(root, POSTMAN_IN);
  const entries = await readdir(folder, { recursive: true }).catch((error) => {
    // No collections at all is every scenario without a request, not a crash.
    if (error.code === 'ENOENT') {
      return [];
    }
    throw error;
  });
  const ids = new Set();
  for (const file of entries) {
    if (!file.endsWith('.postman_collection.json')) {
      continue;
    }
    const collection = JSON.parse(
      await readFile(path.join(folder, file), 'utf8'),
    );
    for (const { name } of requestsIn(collection.item ?? [])) {
      const id = typeof name === 'string' ? REQUEST_ID.exec(name) : null;
      if (id !== null) {
        ids.add(id[1]);
      }
    }
  }
  return ids;
}
