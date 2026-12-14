# destructure-dot-access

Flags a hook return dot-accessed `minCount` or more times.

**Tenet:** call sites read flat. Name what you use once, at the top, instead of reaching into the same object repeatedly.

```ts
const query = useEntries();
return query.isLoading ? null : query.data;      // ✗

const { isLoading, data } = useEntries();
return isLoading ? null : data;                   // ✓
```

Skipped: `useRef` and `useSharedValue` returns (their `.current` / `.value` is a live accessor), `useQueryClient` returns (a class instance whose methods lose `this` when destructured), and imports. A dotted import (`useStack.getState()`, `<Summary.Card>`, `z.string()`) is a qualified name, not a reach into an object.

## Options

| Option | Default | Meaning |
|---|---|---|
| `minCount` | `2` | Accesses needed to report |
