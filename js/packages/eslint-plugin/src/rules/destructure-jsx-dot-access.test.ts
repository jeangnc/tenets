import path from "node:path";
import { inFile, typedRuleTesterIn } from "../rule-tester.ts";
import { destructureJsxDotAccess } from "./destructure-jsx-dot-access.ts";

const fixtureRoot = path.join(import.meta.dirname, "fixtures", "destructure");
const filename = path.join(fixtureRoot, "example.tsx");
const types =
  'import type { Client, QueryResult, RefObject, Signal, Thing, Variant } from "./types";';
const row = (parameter: string, props: string, body = "") =>
  `${types}\ndeclare const Row: any;\nfunction C(${parameter}) { ${body} return <Row ${props} />; }`;
const reports = (count: number) =>
  Array.from({ length: count }, () => ({ messageId: "destructure" as const }));

typedRuleTesterIn(fixtureRoot).run("destructure-jsx-dot-access", destructureJsxDotAccess, {
  valid: [
    "<Row onOpen={entry.open} label={title} />",
    "<Row onOpen={entry.open} onClose={other.close} />",
    "<Row a={entry[key]} b={entry[other]} />",
    {
      code: row("entry: Thing", "a={entry.a} b={entry.b}"),
      options: [{ minCount: 3 }],
    },
    {
      code: row("signal: Signal<number>", "a={signal.value} b={signal.value}"),
      options: [{ cellTypes: ["Signal"] }],
    },
    row("ref: RefObject<number>", "a={ref.current} b={ref.current}"),
    row("entry?: Thing", "a={entry?.a} b={entry?.b}"),
    row("list: number[]", "a={list.length} b={list.at(0)}"),
    row("pair: [number, string]", "a={pair.length} b={pair.at(0)}"),
    row("action: (() => void) & Thing", "a={action.a} b={action.b}"),
    row("client: Client", "a={client.invalidate} b={client.reset}"),
    row("variant: Variant", "a={variant.kind} b={variant.a}"),
    row("entry: Thing", "a={entry.a} b={entry.b}", "entry.a = 1;"),
    row("entry: Thing", "a={entry.a} b={entry.b}", "entry = other;"),
  ].map(inFile(filename)),
  invalid: [
    {
      code: row("entry: Thing", "onOpen={entry.a} onClose={entry.b}"),
      errors: reports(2),
    },
    {
      code: row("entry: any", "a={entry.payee.name} b={entry.amount}"),
      errors: reports(2),
    },
    {
      code: row("query: QueryResult", "a={query.data} b={query.error}"),
      errors: reports(2),
    },
    {
      code: row("signal: Signal<number>", "a={signal.value} b={signal.value}"),
      errors: reports(2),
    },
  ].map((test) => ({ ...test, filename })),
});
