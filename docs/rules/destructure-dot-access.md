# destructure-dot-access

Flags a hook return dot-accessed `minCount` or more times.

**Tenet:** call sites read flat. Name what you use once, at the top, instead of reaching into the same object repeatedly.

```ts
const query = useEntries();
return query.isLoading ? null : query.data;      // ✗

const { isLoading, data } = useEntries();
return isLoading ? null : data;                   // ✓
```

Skipped, judged on the variable's declared type:

- nullable types, arrays and tuples, callables, and class instances (destructuring them loses `this` or needs narrowing);
- mutable cells: `RefObject`, `MutableRefObject`, `SharedValue`, and any type named in `cellTypes`, however the hook is named;
- a union when an accessed property is missing on some constituent, because the access needs narrowing. A union whose constituents all carry the accessed properties, such as a TanStack query result, is still reported;
- a variable written through, by reassignment or a member write such as `ref.current = x`.

A type that is `any` or unresolved is reported. Imports are never tracked: a dotted import (`useStack.getState()`, `<Summary.Card>`, `z.string()`) is a qualified name, not a reach into an object.

## Type information

Enable typed linting for the files it runs on:

```js
languageOptions: {
  parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
}
```

Without it the rule throws `tenets/destructure-dot-access needs type information to lint <file>`. It sits in the `typed` preset.

## Options

| Option | Default | Meaning |
|---|---|---|
| `minCount` | `2` | Accesses needed to report |
| `cellTypes` | `[]` | Type names added to the built-in mutable cells. |
