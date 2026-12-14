# file-stutter

Flags sibling files that repeat a filename prefix or suffix at a word boundary. Reports once per file per cluster.

**Tenet:** a repeated prefix across siblings is a leaked namespace. Promote it to a concept folder and drop it from the leaves.

```
ledger/
  FooBar.tsx         ✗ prefix 'Foo' → foo/Bar.tsx
  FooBaz.tsx         ✗ prefix 'Foo' → foo/Baz.tsx
  barWire.ts         ✗ suffix 'Wire' → wire/bar.ts
  bazWire.ts         ✗ suffix 'Wire' → wire/baz.ts
```

Each report names the file's target, relative to its folder. The concept folder is camelCase, except when a member is a component named after the token: `Foo.tsx` owns `Foo/`, so `FooBar.tsx` goes to `Foo/Bar.tsx`. A member named after the token itself (`Foo.tsx`, `useFoo.ts`) stays and is told where the others go. A file in both a prefix and a suffix cluster gets one report for each, so `BarFoo.tsx` can go to `bar/Foo.tsx` or `foo/Bar.tsx`.

Grouping folders (`components/`, `hooks/`) are not concepts, so a cluster inside one is hoisted above it. `components/` is dropped, and `hooks/` stays inside the concept. This produces the layout [`placement`](placement.md) recognizes as an owner:

```
feature/
  components/FooBar.tsx     ✗ → feature/foo/Bar.tsx
  components/FooBaz.tsx     ✗ → feature/foo/Baz.tsx
  hooks/useFooBar.ts        ✗ → feature/foo/hooks/useBar.ts
  hooks/useFooBaz.ts        ✗ → feature/foo/hooks/useBaz.ts
```

When the token is the containing folder's name, ignoring case and a plural `s`, the folder already is the concept. The report targets the same folder with the leaf name (`lists/ListRow.tsx` → `lists/Row.tsx`), and a member named after the token itself (`lists/List.tsx`) is not reported.

A file named for what it exports leaves its cluster, judged per cluster through the TypeScript program (a sibling on disk but outside the program counts as not named for an export):

- *Suffix:* a file that exports a binding named exactly its stem leaves before the size threshold is applied. The last word of `DateCell`, `SaveButton`, `useSuspenseQuery` or `createEntry` says what the thing is, and it must stay in the name used at the call site. `SaveButton.tsx`, `DeleteButton.tsx` and `IconButton.tsx` stay flat.
- *Prefix:* a file whose stem-named export is a plain function (neither a component returning JSX nor a `use*` hook) leaves, unless the function returns a named type led by the cluster word. `deleteEntry.ts` and `buildRows.ts` leave; `recurrenceForm.ts` returning `RecurrenceForm` stays. Components and hooks never leave a prefix cluster, so `PermissionBanner.tsx` and `useAccountSummary.ts` are still reported.
- A noun-led function family returning unrelated types is an accepted miss. A file whose stem-named export is a value, class or type, and a file with no such export, stay in the cluster.

Word boundaries are an uppercase letter, `_`, or the character after `_`, so `foo_bar.ts` and `foobar.ts` never cluster, and neither do `Foo.tsx` and `Foos.tsx`. The hook marker `use` before an uppercase letter is not a token: `useFoo.ts` and `useBar.ts` never cluster, `useFooBar.ts` and `useFooBaz.ts` cluster on `Foo`, and `useBarFoo.ts` and `useFoo.ts` cluster on the suffix `Foo`. A prefix cluster is skipped when a sibling directory already has the prefix's name. `index.*`, `*.test.*`, `*.spec.*`, `*.testkit.*`, `*.gen.*`, `*.generated.*`, and `.d.ts` files neither report nor count as siblings. Only `.ts`, `.tsx`, `.js`, and `.jsx` files take part.

## Type information

Enable typed linting for the files it runs on:

```js
languageOptions: {
  parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
}
```

Without it the rule throws `tenets/file-stutter needs type information to lint <file>`. It sits in the `typed` preset.

## Options

| Option | Default | Meaning |
|---|---|---|
| `directions` | `["prefix", "suffix"]` | Which ends of the filename to compare |
| `minTokenLength` | `3` | Shortest prefix or suffix reported |
| `minClusterSize` | `2` | Fewest files in a cluster |
| `ignore` | `[]` | Regexes; matching basenames are skipped, e.g. `["\\.stories\\.tsx?$"]` |

```js
"tenets/file-stutter": ["warn", { ignore: ["\\.stories\\.tsx?$"] }]
```

Sibling identifiers in a package get the same check from [`name-stutter`](name-stutter.md).

## Go: `filestutter`

A golangci-lint module plugin. It flags sibling `.go` files in one package that share a leading or trailing `_`-separated word, such as `entry_list.go` and `entry_row.go`. Tests and generated files are skipped. A file that declares a method on a type declared outside the cluster is bound to that type and leaves the cluster; the cluster is reported only while two or more files remain. A type declared in any file of the original cluster counts as inside it, even when that file leaves. It takes no settings; silence a deliberate cluster with an `exclusions.rules` entry naming `filestutter`.

```yaml
# .golangci.yml
linters:
  enable: [filestutter]
  settings:
    custom:
      filestutter:
        type: module
```
