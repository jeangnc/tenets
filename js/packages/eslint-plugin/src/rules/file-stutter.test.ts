import fs from "node:fs";
import path from "node:path";
import { ruleTester, typedRuleTesterIn } from "../rule-tester.ts";
import { fileStutter } from "./file-stutter.ts";

const fixtureRoot = path.join(import.meta.dirname, "fixtures", "file-stutter");
const fixture = (file: string) => path.join(fixtureRoot, file);
const code = "export {};";
const onDisk = (file: string) => ({
  code: fs.readFileSync(fixture(file), "utf8"),
  filename: fixture(file),
});

typedRuleTesterIn(fixtureRoot).run("file-stutter", fileStutter, {
  valid: [
    { code, filename: fixture("lone/Solo.tsx") },
    { code, filename: fixture("short-token/Aa.tsx") },
    { code, filename: fixture("already-namespaced/FooBar.tsx") },
    { code, filename: fixture("test-siblings/FooBar.tsx") },
    { code, filename: fixture("non-modules/FooBar.test.tsx") },
    { code, filename: fixture("non-modules/index.ts") },
    { code, filename: fixture("type-root/FooBar.tsx") },
    {
      code,
      filename: fixture("icons/UndoRedoToolbar.tsx"),
      options: [{ ignore: ["Icon\\.tsx?$"] }],
    },
    { code, filename: fixture("inner-substring/fooWire.ts") },
    { code, filename: fixture("generated-suffix/fooWire.ts") },
    { code, filename: fixture("testkit-siblings/fooWire.testkit.ts") },
    { code, filename: fixture("testkit-siblings/barWire.testkit.ts") },
    { code, filename: fixture("test-helper-siblings/fooWire.test.helpers.ts") },
    { code, filename: fixture("platform-test-siblings/fooBar.tsx") },
    { code, filename: fixture("pascal-prefix/FooBar.tsx"), options: [{ minTokenLength: 4 }] },
    { code, filename: fixture("pascal-prefix/FooBar.tsx"), options: [{ minClusterSize: 3 }] },
    { code, filename: fixture("camel-suffix/fooWire.ts"), options: [{ directions: ["prefix"] }] },
    { code, filename: fixture("hooks/useFoo.ts") },
    { code, filename: fixture("bare-token/Foos.tsx") },
    onDisk("named-suffix/SaveButton.tsx"),
    onDisk("named-suffix/DeleteButton.tsx"),
    onDisk("named-suffix/IconButton.tsx"),
    onDisk("named-function-suffix/createEntry.ts"),
    onDisk("suffix-pair/RowButton.ts"),
    onDisk("suffix-mixed/SaveButton.tsx"),
    onDisk("verb-prefix/deleteEntry.ts"),
    onDisk("verb-prefix/deletePayee.ts"),
    onDisk("prefix-mixed/recurrenceOf.ts"),
    onDisk("lists/List.tsx"),
  ],
  invalid: [
    {
      code,
      filename: fixture("hook-prefix/useFooBar.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "useFooBar.ts, useFooBaz.ts",
            target: "foo/useBar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("hook-suffix/useBarFoo.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "useBarFoo.ts, useFoo.ts",
            target: "foo/useBar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("hook-suffix/useFoo.ts"),
      errors: [
        {
          messageId: "namesNamespace",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "useBarFoo.ts, useFoo.ts",
            directory: "foo/",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("pascal-prefix/FooBar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "FooBar.tsx, FooBaz.tsx",
            target: "foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("bare-token/FooBar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "Foo.tsx, FooBar.tsx",
            target: "Foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("bare-token/Foo.tsx"),
      errors: [
        {
          messageId: "namesNamespace",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "Foo.tsx, FooBar.tsx",
            directory: "Foo/",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("non-modules/FooBar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "FooBar.tsx, FooBaz.tsx",
            target: "foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("lower-prefix/fooBar.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "foo",
            members: "fooBar.ts, fooBaz.ts",
            target: "foo/bar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("icons/UndoRedoToolbar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Undo",
            members: "UndoIcon.tsx, UndoRedoToolbar.tsx",
            target: "undo/RedoToolbar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("camel-suffix/fooWire.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Wire",
            members: "barWire.ts, fooWire.ts",
            target: "wire/foo.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("snake-suffix/foo_wire.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "wire",
            members: "bar_wire.ts, foo_wire.ts",
            target: "wire/foo.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("snake-prefix/foo_bar.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "foo",
            members: "foo_bar.ts, foo_baz.ts",
            target: "foo/bar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("prefix-and-suffix/fooWire.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "foo",
            members: "fooBarWire.ts, fooWire.ts",
            target: "foo/wire.ts",
          },
        },
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Wire",
            members: "fooBarWire.ts, fooWire.ts",
            target: "wire/foo.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-prefix/components/FooBar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "FooBar.tsx, FooBaz.tsx",
            target: "../foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-hooks/hooks/useFooBar.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "useFooBar.ts, useFooBaz.ts",
            target: "../foo/hooks/useBar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-owner/components/FooBar.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "Foo.tsx, FooBar.tsx",
            target: "../Foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-owner/components/Foo.tsx"),
      errors: [
        {
          messageId: "namesNamespaceInGroupingFolder",
          data: {
            direction: "prefix",
            token: "Foo",
            members: "Foo.tsx, FooBar.tsx",
            directory: "../Foo/",
            target: "../Foo.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("component-suffix/BarFoo.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "BarFoo.tsx, BazFoo.tsx",
            target: "foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-suffix/components/BarFoo.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "BarFoo.tsx, BazFoo.tsx",
            target: "../foo/Bar.tsx",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("grouping-suffix-hooks/hooks/useBarFoo.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "useBarFoo.ts, useBazFoo.ts",
            target: "../foo/hooks/useBar.ts",
          },
        },
      ],
    },
    {
      code,
      filename: fixture("both-directions/BarFoo.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Bar",
            members: "BarBaz.tsx, BarFoo.tsx",
            target: "bar/Foo.tsx",
          },
        },
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Foo",
            members: "BarFoo.tsx, BazFoo.tsx",
            target: "foo/Bar.tsx",
          },
        },
      ],
    },
    {
      ...onDisk("suffix-mixed/RowButton.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Button",
            members: "CellButton.ts, RowButton.ts",
            target: "button/Row.ts",
          },
        },
      ],
    },
    {
      ...onDisk("outside-program/RowButton.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "suffix",
            token: "Button",
            members: "CellButton.ts, RowButton.ts",
            target: "button/Row.ts",
          },
        },
      ],
    },
    {
      ...onDisk("typed-prefix/recurrenceForm.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "recurrence",
            members: "recurrenceForm.ts, recurrenceRule.ts",
            target: "recurrence/form.ts",
          },
        },
      ],
    },
    {
      ...onDisk("prefix-mixed/recurrenceForm.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "recurrence",
            members: "recurrenceForm.ts, recurrenceRule.ts",
            target: "recurrence/form.ts",
          },
        },
      ],
    },
    {
      ...onDisk("value-prefix/budgetRate.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "budget",
            members: "budgetCap.ts, budgetRate.ts",
            target: "budget/rate.ts",
          },
        },
      ],
    },
    {
      ...onDisk("component-prefix/PermissionBanner.tsx"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Permission",
            members: "PermissionBanner.tsx, PermissionToast.tsx",
            target: "permission/Banner.tsx",
          },
        },
      ],
    },
    {
      ...onDisk("hook-prefix-exported/useAccountSummary.ts"),
      errors: [
        {
          messageId: "fileStutter",
          data: {
            direction: "prefix",
            token: "Account",
            members: "useAccountList.ts, useAccountSummary.ts",
            target: "account/useSummary.ts",
          },
        },
      ],
    },
    {
      ...onDisk("lists/ListRow.tsx"),
      errors: [
        {
          messageId: "fileEchoesFolder",
          data: {
            direction: "prefix",
            token: "List",
            members: "List.tsx, ListHeader.tsx, ListRow.tsx",
            target: "Row.tsx",
          },
        },
      ],
    },
    {
      ...onDisk("list/ListRow.tsx"),
      errors: [
        {
          messageId: "fileEchoesFolder",
          data: {
            direction: "prefix",
            token: "List",
            members: "ListHeader.tsx, ListRow.tsx",
            target: "Row.tsx",
          },
        },
      ],
    },
  ],
});

ruleTester.run("file-stutter without an absolute filename", fileStutter, {
  valid: [{ code, filename: "relative/FooBar.tsx" }],
  invalid: [],
});
