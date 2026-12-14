# name-stutter

Flags three or more sibling identifiers that share a leading word that names a thing, or the same two trailing words. Reports once per cluster, at its first member.

**Tenet:** a word repeated across sibling names is a namespace the names are carrying by hand. Promote it to a type or package and drop it from the members.

```go
type targetLease struct{}    // ✗ prefix "target" → a target type with Lease, Override, Period
type targetOverride struct{}
type targetPeriod struct{}

func sumByMonth()         {} // ✗ suffix "byMonth" → a byMonth index or package
func postedSpendByMonth() {}
func OutstandingByMonth() {}
```

Siblings are a package's top-level functions, types, variables, and constants, or the methods of one receiver type. Tests and generated files are skipped.

Words split at camelCase and `_` boundaries. An acronym run is one word, so `writeJSON` has two words and `ListIDsByPayee` has four. A prefix needs at least three letters and a name of two or more words. A suffix is the last two words of a name with three or more.

A prefix cluster is a namespace only when it names a thing. It is reported when at least one member is a type, constant, or variable, or a function whose first result is a named type led by the cluster word. The result is unwrapped through pointers, slices, maps, and iterators (`iter.Seq`, `iter.Seq2`, through the last type argument), may come from any package, and matches the word with or without a plural `s`. Go functions are verb-first, so `lockAccount`, `requireSession`, and `sameDay` never report on their verb. A family of `scheduleRows() []Schedule` and its siblings does.

Members count as things, not names. A constructor, a function whose first result is a type declared in the package (or a pointer to it) and whose name contains that type's words, counts as that type. A parameter type counts as the function that takes it when the type's name extends the function's name, so `applyPivotUpdate` with `applyPivotUpdateParams` is one member.

A suffix is judged on the full name, so `newFooBar` carries the suffix `fooBar`.

These never cluster:

- **Enumerated values.** A constant of a named type, or a variable whose type this package declares, is already namespaced by its type. `StatusOpen`, `StatusPaid`, and `StatusClosed` pass.
- **Sentinel errors.** A package-level variable whose type implements `error` is a value to compare with `errors.Is`, enumerated by its own message. `ErrSplitEmpty`, `ErrSplitOverflow`, and `ErrSplitUnbalanced` pass, whatever error type they hold.
- **Functions named for their result.** A function or method whose name is, word for word, the name of the type its first result unwraps to, declared in another package, is a lookup of that type, not a member of a namespace. `cardBill` returning `api.CardBill` and `entryParts` returning `entry.Parts` (the type's package name, then the type name) pass. When the result is a slice, the last word may be the regular plural: `entryClaims` returning `[]api.EntryClaim`, `accountStatuses`, `counterpartyEntries`. A map or a lone value takes no plural. A name that only contains the type's name, a result type from the same package, and a parameter type exempt nothing.
- **Variants of a sealed sum.** A type that implements an interface declared in the same package is already namespaced by it, when the interface is a marker: it has at least one method, every method is unexported with no arguments and no results, and every implementation in the package has an empty body. `nodeAdd`, `nodeSub`, and `nodeMul` behind `interface{ sealed() }` pass. An empty interface, an exported method, a method that returns or does something, or a single non-empty implementation makes it a real contract, and its implementers cluster as usual.
- **Interface-mandated methods.** A method is skipped when its receiver implements an interface that declares it and that interface lives in a package the receiver's package imports. The name is not the author's to choose, as with a generated server interface.

## Go: `namestutter`

A golangci-lint module plugin.

| Setting | Default | Meaning |
|---|---|---|
| `ignore` | `[]` | Cluster words to never report, matched without case, e.g. `["lock", "byMonth"]` |

```yaml
# .golangci.yml
linters:
  enable: [namestutter]
  settings:
    custom:
      namestutter:
        type: module
        settings:
          ignore: [lock]
```

See the README for the `.custom-gcl.yml` build.
