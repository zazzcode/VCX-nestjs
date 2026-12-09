declare module 'dot-prop' {
  const dotProp: {
    get(object: unknown, path: string): unknown;
    set(object: unknown, path: string, value: unknown): unknown;
    has(object: unknown, path: string): boolean;
    delete(object: unknown, path: string): void;
  };
  export default dotProp;
}
