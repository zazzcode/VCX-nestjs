// Checking a catalogue entry against the schema: the keywords this repository's
// schema uses, and nothing more, so that the schema is the one description of an
// entry and nothing has to be kept in step with it.

/**
 * Checks a value against a schema, for the keywords this repository's schema uses.
 *
 * @param {unknown} value
 * @param {Record<string, any>} schema
 * @param {Record<string, any>} root The whole schema, which holds the `$defs`.
 * @param {string} at Where `value` sits, for the message. Empty for the whole catalogue.
 * @returns {string[]} What is wrong, each with the path to the value.
 */
export function validateAgainst(value, schema, root, at = '') {
  const where = at || 'the catalogue';
  if (typeof schema.$ref === 'string') {
    const definition = schema.$ref.replace(/^#\/\$defs\//, '');
    return validateAgainst(value, root.$defs?.[definition] ?? {}, root, at);
  }
  if (schema.type !== undefined && !isOfType(value, schema.type)) {
    return [`${where}: expected ${schema.type}, received ${describe(value)}`];
  }
  if (schema.enum !== undefined && !schema.enum.includes(value)) {
    return [
      `${where}: "${String(value)}" is not one of ${schema.enum.join(', ')}`,
    ];
  }
  if (schema.const !== undefined && value !== schema.const) {
    return [
      `${where}: expected "${String(schema.const)}", received "${String(value)}"`,
    ];
  }
  if (
    schema.pattern !== undefined &&
    typeof value === 'string' &&
    !new RegExp(schema.pattern).test(value)
  ) {
    return [`${where}: "${value}" does not match /${schema.pattern}/`];
  }
  if (
    typeof schema.minLength === 'number' &&
    typeof value === 'string' &&
    value.length < schema.minLength
  ) {
    return [`${where}: shorter than ${schema.minLength} characters`];
  }

  const problems = [];
  if (schema.type === 'object') {
    for (const key of schema.required ?? []) {
      if (!Object.hasOwn(value, key)) {
        problems.push(`${where}: "${key}" is missing`);
      }
    }
    for (const [key, property] of Object.entries(value)) {
      const propertySchema = schema.properties?.[key];
      if (propertySchema === undefined) {
        if (schema.additionalProperties === false) {
          problems.push(`${where}: "${key}" is not a field of an entry`);
        }
      } else {
        const below = at ? `${at}.${key}` : key;
        problems.push(
          ...validateAgainst(property, propertySchema, root, below),
        );
      }
    }
  }
  if (schema.type === 'array') {
    value.forEach((item, index) =>
      problems.push(
        ...validateAgainst(item, schema.items ?? {}, root, `${at}[${index}]`),
      ),
    );
    if (schema.uniqueItems && new Set(value).size !== value.length) {
      problems.push(`${where}: the same entry appears twice`);
    }
  }
  return problems;
}

/** Whether a value is of the schema's `type`, for the types this schema uses. */
export function isOfType(value, type) {
  switch (type) {
    case 'object':
      return (
        typeof value === 'object' && value !== null && !Array.isArray(value)
      );
    case 'array':
      return Array.isArray(value);
    case 'string':
      return typeof value === 'string';
    case 'boolean':
      return typeof value === 'boolean';
    default:
      return false;
  }
}

/** A value as a message can name it: `null`, an array, an object, or the value with its type. */
export function describe(value) {
  if (value === null) {
    return 'null';
  }
  if (Array.isArray(value)) {
    return 'an array';
  }
  return typeof value === 'object'
    ? 'an object'
    : `${typeof value} "${String(value)}"`;
}
