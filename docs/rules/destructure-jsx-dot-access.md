# destructure-jsx-dot-access

Flags one JSX element whose props dot-access the same base identifier `minCount` or more times.

**Tenet:** call sites read flat. Destructure once at the top of the function.

```tsx
<Row onOpen={entry.open} onClose={entry.close} />   // ✗

const { open, close } = entry;
<Row onOpen={open} onClose={close} />               // ✓
```

The base is judged on its declared type with the same predicate as `destructure-dot-access`: nullable, array, tuple, callable, class-instance and mutable-cell types, unions where an accessed property needs narrowing, and variables written through are skipped. An `any` or unresolved type is reported, and so is a union whose constituents all carry the accessed properties. A base that is not declared in scope is skipped.

## Type information

Enable typed linting for the files it runs on:

```js
languageOptions: {
  parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
}
```

Without it the rule throws `tenets/destructure-jsx-dot-access needs type information to lint <file>`. It sits in the `typed` preset.

## Options

| Option | Default | Meaning |
|---|---|---|
| `minCount` | `2` | Props needed to report |
| `cellTypes` | `[]` | Type names added to the built-in mutable cells (`RefObject`, `MutableRefObject`, `SharedValue`). |
