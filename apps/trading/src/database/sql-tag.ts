export interface TaggedSql {
  readonly text: string;
  readonly values: readonly unknown[];
}

export function sql(
  text: TemplateStringsArray,
  ...values: unknown[]
): TaggedSql {
  return { text: text.join('?'), values };
}
