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

const labelledHandleSpellings = (label: "readonly " | "") => ({
  interface: `interface Shape { ${label}label: string; run(): void }\nexport const shape: Shape = null!;`,
  alias: `type Shape = { ${label}label: string; run(): void };\nexport const shape: Shape = null!;`,
  literal:
    label === ""
      ? 'export const shape = { label: "x", run() {} };'
      : 'export const shape = { label: "x", run() {} } as const;',
  intersection: `type Shape = { run(): void } & { ${label}label: string };\nexport const shape: Shape = null!;`,
  class: `class Shape { ${label}label = "x"; run() {} }\nexport const shape = new Shape();`,
});

const sameVerdictInEverySpelling = (label: "readonly " | "") =>
  Object.entries(labelledHandleSpellings(label)).map(([spelling, code]) => ({
    name: `a ${label === "" ? "mutable" : "readonly"} label beside a function, written as ${spelling}`,
    code,
  }));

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
    ...sameVerdictInEverySpelling("readonly "),
    {
      name: "a destination with a phantom under a symbol its module does not export",
      code: [
        "declare const destinationTypes: unique symbol;",
        "interface Destination {",
        "  readonly id: string;",
        "  receive(): void;",
        "  parse(): void;",
        "  [destinationTypes]?: readonly [string, number];",
        "}",
        "export const destination: Destination = null!;",
      ].join("\n"),
    },
    {
      name: "a destination read from a declaration file",
      code: 'export { destination } from "./destination";',
    },
    {
      name: "a url definition",
      code: "interface UrlDefinition { readonly destination: string; bind(parse: () => void): void }\nexport const entryUrl: UrlDefinition = null!;",
    },
    {
      name: "a class instance holding private members beside public methods",
      code: "class Cart { private items = new Map<string, number>(); #secret = [1]; protected extra = ['x']; add() {} }\nexport const cart = new Cart();",
    },
    {
      name: "a class with a static iterator",
      code: "export class Bag { static [Symbol.iterator]() { return [][Symbol.iterator](); } }",
    },
    {
      name: "a namespace of namespaces",
      code: "export const nested: { a: { run(): void }; b: { c: { run(): void } } } = null!;",
    },
    {
      name: "a handle whose label is readonly through Readonly",
      code: "export const handle: Readonly<{ label: string; run(): void }> = null!;",
    },
    {
      name: "a handle with an optional function beside a required one",
      code: "export const handle: { readonly label: string; run(): void; stop?: () => void } = null!;",
    },
    {
      name: "a handle whose readonly member is a union of literals",
      code: 'export const handle: { readonly kind: "a" | "b"; run(): void } = null!;',
    },
    {
      name: "a handle whose readonly member is an optional scalar",
      code: "export const handle: { readonly label?: string; run(): void } = null!;",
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
    ...sameVerdictInEverySpelling("").map((test) => ({ ...test, errors: data("shape") })),
    ...(
      [
        ["a number", "export const count: number = null!;", "count"],
        ["a boolean", "export const enabled: boolean = null!;", "enabled"],
        ["a bigint", "export const big: bigint = null!;", "big"],
        ["a branded string", 'export const id: string & { readonly brand: "id" } = null!;', "id"],
        ["an array", "export const names: string[] = null!;", "names"],
        ["a tuple", "export const pair: [string, number] = null!;", "pair"],
        ["a map", "export const byId: Map<string, number> = null!;", "byId"],
        ["a set", "export const ids: Set<string> = null!;", "ids"],
        ["a record", "export const totals: Record<string, number> = null!;", "totals"],
        [
          "a status map pairing a label with a component",
          "export const statuses: { pending: { label: string; Icon: () => null } } = null!;",
          "statuses",
        ],
        [
          "a class instance exposing a table",
          "class Labels { labels = { open: 'Open' }; format() {} }\nexport const labels = new Labels();",
          "labels",
        ],
        [
          "a class instance exposing an array beside a method",
          "class Cart { items = ['a']; format() {} }\nexport const cart = new Cart();",
          "cart",
        ],
        [
          "a string beside an optional function",
          "export const status: { pending: string; format?: () => string } = null!;",
          "status",
        ],
        [
          "an interface whose only function is optional",
          "interface Formatter { format?: () => string }\nexport const formatter: Formatter = null!;",
          "formatter",
        ],
        [
          "a payload under an exported symbol",
          'import { exportedKey } from "./symbols";\nexport const payload: { [exportedKey]: string[]; format(): void } = null!;',
          "payload",
        ],
        [
          "a payload under a well-known symbol",
          "export const payload: { [Symbol.unscopables]: string[]; format(): void } = null!;",
          "payload",
        ],
        [
          "scalars beside a nested namespace",
          'export const status = { pending: "Pending", helpers: { format() {} } };',
          "status",
        ],
        [
          "a handle nested in a namespace",
          "export const group: { helpers: { readonly label: string; run(): void } } = null!;",
          "group",
        ],
        [
          "an object of functions with an index signature",
          "export const registry: { run(): void; [name: string]: () => void } = null!;",
          "registry",
        ],
        [
          "a readonly member that is a union of a scalar and an array",
          "export const handle: { readonly table: string | string[]; run(): void } = null!;",
          "handle",
        ],
      ] satisfies [name: string, code: string, exported: string][]
    ).map(([name, code, exported]) => ({
      name,
      code,
      errors: data(exported),
    })),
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
