import path from "node:path";
import { ruleTester } from "../rule-tester.ts";
import { strandedTest } from "./stranded-test.ts";

const fixture = (file: string) => path.join(import.meta.dirname, "fixtures", "stranded-test", file);
const code = "export {};";

ruleTester.run("stranded-test", strandedTest, {
  valid: [
    { name: "a test beside its file", code, filename: fixture("beside/Foo.test.tsx") },
    {
      name: "a test of one aspect of its file",
      code,
      filename: fixture("aspect/Foo.bar.test.tsx"),
    },
    {
      name: "a test beside the folder its component owns",
      code,
      filename: fixture("folder/Foo.test.tsx"),
    },
    { name: "a spec beside a platform file", code, filename: fixture("platform/Foo.spec.tsx") },
    {
      name: "a test in a __tests__ bucket",
      code,
      filename: fixture("bucket/__tests__/Foo.test.tsx"),
    },
    {
      name: "a test nested inside a __tests__ bucket",
      code,
      filename: fixture("bucket/__tests__/unit/Foo.test.tsx"),
    },
    {
      name: "a platform test beside its file",
      code,
      filename: fixture("platform-test/Bar.test.ios.tsx"),
    },
    { name: "a file that is not a test", code, filename: fixture("alone/Bar.tsx") },
    { name: "a testkit", code, filename: fixture("only-tests/Foo.testkit.ts") },
    { name: "a file with no absolute path", code, filename: "relative/Foo.test.tsx" },
  ],
  invalid: [
    {
      name: "a platform test whose file is not in the folder",
      code,
      filename: fixture("platform-test/Foo.test.ios.tsx"),
      errors: [{ messageId: "stranded", data: { basename: "Foo.test.ios.tsx", subject: "Foo" } }],
    },
    {
      name: "a test whose file is not in the folder",
      code,
      filename: fixture("alone/Foo.test.tsx"),
      errors: [{ messageId: "stranded", data: { basename: "Foo.test.tsx", subject: "Foo" } }],
    },
    {
      name: "a test beside only a spec and a testkit of its name",
      code,
      filename: fixture("only-tests/Foo.test.tsx"),
      errors: [{ messageId: "stranded", data: { basename: "Foo.test.tsx", subject: "Foo" } }],
    },
  ],
});
