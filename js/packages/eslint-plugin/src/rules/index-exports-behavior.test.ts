import path from "node:path";
import { RuleTester } from "@typescript-eslint/rule-tester";
import parser from "@typescript-eslint/parser";
import { TSESLint } from "@typescript-eslint/utils";
import { describe, expect, it } from "vitest";
import { indexExportsBehavior } from "./index-exports-behavior.ts";

const fixtureRoot = path.join(import.meta.dirname, "fixtures", "index-exports-behavior");
const index = path.join(fixtureRoot, "cart", "index.ts");
const inCart = (file: string) => path.join(fixtureRoot, "cart", file);

const typedRuleTester = new RuleTester({
  languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: fixtureRoot } },
});

const data = (name: string) => [{ messageId: "data" as const, data: { name } }];

typedRuleTester.run("index-exports-behavior", indexExportsBehavior, {
  valid: [
    { name: "a re-exported function", code: 'export { total } from "./total";' },
    { name: "a re-exported hook", code: 'export { useTotal } from "./total";' },
    { name: "a re-exported class", code: 'export { Cart } from "./total";' },
    { name: "a declared function", code: "export function double(n: number) { return n * 2; }" },
    { name: "a type export", code: 'export type { Line } from "./total";' },
    { name: "an inline type specifier", code: 'export { type Line, total } from "./total";' },
    { name: "a type-only export star", code: 'export type * from "./types";' },
    { name: "a namespace of types", code: 'export * as types from "./types";' },
    { name: "a namespace of functions", code: 'export * as totals from "./total";' },
    { name: "an object of functions", code: 'export { format } from "./context";' },
    { name: "a union of functions", code: 'export { maybeTotal } from "./context";' },
    {
      name: "a default function",
      code: "export default function double(n: number) { return n * 2; }",
    },
    { name: "a default class", code: "export default class Basket {}" },
    { name: "an anonymous default class", code: "export default class {}" },
    { name: "a default interface", code: "export default interface Basket { size: number }" },
    {
      name: "a default identifier that names a class",
      code: "class Basket {}\nexport default Basket;",
    },
    {
      name: "a function re-exported as default",
      code: 'export { total as default } from "./total";',
    },
    {
      name: "data inside a namespace that is not exported",
      code: "namespace Internal { export const LIMIT = 10; }\nexport function limit() { return Internal.LIMIT; }",
    },
    {
      name: "an exported namespace of functions",
      code: "export namespace math { export function double(n: number) { return n * 2; } }",
    },
    { name: "an object with a member typed any", code: 'export { looseMember } from "./context";' },
    {
      name: "a bare export star inside an ambient module",
      code: 'declare module "virtual" { export * from "./total"; }\nexport {};',
    },
    { name: "a value typed any", code: 'export { loose } from "./context";' },
    {
      name: "a value from an unresolved module",
      code: 'export { thing } from "missing-package";',
    },
    {
      name: "data exported by a file that is not an index",
      code: "export const LIMIT = 10;",
      filename: inCart("example.ts"),
    },
  ].map((test) => ({ filename: index, ...test })),
  invalid: [
    { name: "a declared constant", code: "export const LIMIT = 10;", errors: data("LIMIT") },
    {
      name: "a re-exported table",
      code: 'export { STATUS_LABELS } from "./status";',
      errors: data("STATUS_LABELS"),
    },
    {
      name: "a re-exported array",
      code: 'export { STATUSES } from "./status";',
      errors: data("STATUSES"),
    },
    {
      name: "a re-exported enum",
      code: 'export { Status } from "./status";',
      errors: data("Status"),
    },
    {
      name: "a renamed constant",
      code: 'export { LIMIT as MAX } from "./status";',
      errors: data("MAX"),
    },
    {
      name: "a local constant exported by name",
      code: "const LIMIT = 10;\nexport { LIMIT };",
      errors: data("LIMIT"),
    },
    {
      name: "a destructured constant",
      code: 'import { STATUS_LABELS } from "./status";\nexport const { open, paid: settled } = STATUS_LABELS;',
      errors: [...data("open"), ...data("settled")],
    },
    {
      name: "a namespace that holds data",
      code: 'export * as status from "./status";',
      errors: data("status"),
    },
    {
      name: "an object that mixes functions with data",
      code: 'export { mixed } from "./context";',
      errors: data("mixed"),
    },
    {
      name: "a context",
      code: 'export { CartContext } from "./context";',
      errors: data("CartContext"),
    },
    {
      name: "an exported namespace that holds data",
      code: "export namespace settings { export const LIMIT = 10; }",
      errors: data("settings"),
    },
    { name: "a default object", code: "export default { limit: 10 };", errors: data("default") },
    {
      name: "a default identifier that names a constant",
      code: "const LIMIT = 10;\nexport default LIMIT;",
      errors: data("default"),
    },
    {
      name: "a constant re-exported as default",
      code: 'export { LIMIT as default } from "./status";',
      errors: data("default"),
    },
    {
      name: "a bare export star",
      code: 'export * from "./total";',
      errors: [{ messageId: "bareExportAll" as const }],
    },
  ].map((test) => ({ filename: index, ...test })),
});

describe("index-exports-behavior without type information", () => {
  const lint = (filename: string) =>
    new TSESLint.Linter().verify(
      "export const LIMIT = 10;",
      {
        files: ["**/*.ts"],
        languageOptions: { parser },
        plugins: { tenets: { rules: { "index-exports-behavior": indexExportsBehavior } } },
        rules: { "tenets/index-exports-behavior": "error" },
      },
      { filename },
    );

  it("throws an error naming the missing parser option on an index", () => {
    expect(() => lint(index)).toThrow(/index-exports-behavior needs type information/);
  });

  it("throws the same error on an index parsed without the TypeScript parser", () => {
    const lintJavaScript = () =>
      new TSESLint.Linter().verify(
        "export const LIMIT = 10;",
        {
          files: ["**/*.js"],
          plugins: { tenets: { rules: { "index-exports-behavior": indexExportsBehavior } } },
          rules: { "tenets/index-exports-behavior": "error" },
        },
        { filename: inCart("index.js") },
      );

    expect(lintJavaScript).toThrow(/index-exports-behavior needs type information/);
  });

  it("reports nothing on a file that is not an index", () => {
    expect(lint(inCart("example.ts"))).toEqual([]);
  });
});
