# index-exports-behavior

Flags an `index` file that exports data, or that uses a bare `export *`. Requires type information.

**Tenet:** a public surface shares behavior, not data. An exported table makes every consumer re-derive what the owner already knows; the owner renders the data or answers the question.

```ts
// src/features/cart/index.ts
export { total, useTotal } from "./total";        // ✓ functions and hooks
export type { Line } from "./total";              // ✓ types
export * as format from "./format";               // ✓ a namespace of functions
export { STATUS_LABELS } from "./status";         // ✗ a table
export { Status } from "./status";                // ✗ an enum
export { CartContext } from "./context";          // ✗ a context; export its provider and hook
export * from "./total";                          // ✗ hides what crosses the boundary
```

Behavior is anything callable or constructible: functions, hooks, components, classes. An object literal or namespace counts when every member is behavior, up to three levels deep. Everything else with a runtime value is data, including an object typed by an interface. A value typed `any` is not judged. A React context (a value with `Provider` and `Consumer`) is data.

Only files named `index` are checked, and only their top-level ES exports: `export =` and `module.exports` are not. An index whose surface is its data, such as a design-token package, opts out:

```js
{ files: ["lib/theme/index.ts"], rules: { "tenets/index-exports-behavior": "off" } }
```

## Type information

Enable typed linting for the index files it runs on:

```js
languageOptions: {
  parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
}
```

Without it the rule throws `tenets/index-exports-behavior needs type information to lint <file>`.
