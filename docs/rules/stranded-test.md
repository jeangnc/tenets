# stranded-test

Flags a `*.test.*` or `*.spec.*` file with no file or folder of its name beside it. The name is the basename up to its first dot.

**Tenet:** a test sits beside what it tests. A test alone in a folder outlived a move or tests something that lives elsewhere.

```
src/cart/Total.tsx
src/cart/Total.test.tsx           ✓
src/cart/Total.rounding.test.tsx  ✓  one aspect of Total
src/cart/Summary.test.tsx         ✗  nothing here is named Summary
```

A subject is any sibling that is not itself a test, spec, or testkit: `Total.tsx`, `Total.ios.tsx`, or the folder `Total/`. Tests inside a `__tests__/` folder are skipped.

Shared test code that several tests call is not a test: name it `*.testkit.*`.
