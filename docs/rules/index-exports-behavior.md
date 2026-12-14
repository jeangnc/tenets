# index-exports-behavior

Flags an `index` file that exports data, or that uses a bare `export *`. Requires type information.

**Tenet:** a public surface shares behavior, not data. An exported table makes every consumer re-derive what the owner already knows; the owner renders the data or answers the question.

```ts
// src/features/cart/index.ts
export { total, useTotal } from "./total";        // ✓ functions and hooks
export type { Line } from "./total";              // ✓ types
export * as format from "./format";               // ✓ a namespace of functions
export { cartHandle } from "./handle";            // ✓ a handle: { readonly id: string; open(): void }
export { STATUS_LABELS } from "./status";         // ✗ a table
export { Status } from "./status";                // ✗ an enum
export { CartContext } from "./context";          // ✗ a context; export its provider and hook
export * from "./total";                          // ✗ hides what crosses the boundary
```

The verdict reads the type's exposed members, never how the type was written. An interface, a type alias, an object literal, an intersection and a class instance with the same members get the same verdict. A value typed `any`, or whose type does not resolve, is not judged.

## What passes

The first step that matches decides.

1. **Behavior.** A callable or constructable value: functions, hooks, components, classes. It wins over every later step, so a class with a static iterator passes. A union passes when every member other than `undefined` passes.
2. **A namespace.** An object with at least one required member, where every member is behavior or is itself a namespace, up to three levels deep.
3. **A handle.** An object with at least one required member that is directly callable, where every other member is callable, optionally callable, or a `readonly` scalar. A handle passes only at the top level of an export; nested in a namespace it is data.

Only exposed members count. A member is not exposed when it is `private`, `protected` or `#private`, or when its key is a `unique symbol` that its own module does not export. A key under an exported or well-known symbol is read normally. The verdict is the same in a source file and in its emitted declaration file.

## What is reported

1. **A scalar.** A primitive, literal, enum, a union of those, or an intersection containing one, such as a branded string.
2. **A collection.** Any other type with an index signature or a `[Symbol.iterator]` member: arrays, tuples, `Map`, `Set`, records.
3. **An object that is neither a namespace nor a handle.** A table, a status map pairing a label with a component, a class instance exposing a table beside a method, an interface whose only function is optional, a mutable scalar beside a function, scalars beside a nested namespace, a payload under an exported symbol.
4. **A React context.** A value with `Provider` and `Consumer`.

## Accepted misses

These pass, and the rule does not try to catch them.

- A `readonly` scalar beside a required function at the top level, such as `{ readonly label: "x"; Icon }` or an `as const` label object with a method.
- A library object whose members are all functions, such as `Date` or a `Promise`.
- A non-iterable collection, such as `WeakMap` or `WeakSet`.
- A function that returns a table.
- A payload under a module-private symbol, which a consumer reaches only by reflection or when another export hands the key out.

Only files named `index` are checked, and only their top-level ES exports: `export =` and `module.exports` are not.

## Type information

Enable typed linting for the index files it runs on:

```js
languageOptions: {
  parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
}
```

Without it the rule throws `tenets/index-exports-behavior needs type information to lint <file>`.
