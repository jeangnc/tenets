# no-direct-intl-format

Flags `new Intl.X(...)` and `Intl.X(...)` for `NumberFormat`, `DateTimeFormat`, `RelativeTimeFormat`, `ListFormat`, `PluralRules`, `Collator`, and `Segmenter`.

**Tenet:** one owner per concept. Locale-aware formatting lives in shared helpers so locale rules cannot drift between call sites. Name the module that owns them in `formatters`; it is the one place allowed to construct `Intl` formats.

```ts
new Intl.NumberFormat("en-US", { style: "currency", currency }).format(amount);   // ✗

formatMoney(amount, currency);                                                     // ✓
```

## Options

| Option | Default | Meaning |
|---|---|---|
| `formatters` | none | Path of the module that owns formatting, e.g. `"src/lib/format"`. It covers `src/lib/format.ts` and every file under `src/lib/format/`; those files are skipped, and the message names the path. A relative path resolves against `parserOptions.tsconfigRootDir`, else ESLint's `cwd`. Without it no file is exempt |
