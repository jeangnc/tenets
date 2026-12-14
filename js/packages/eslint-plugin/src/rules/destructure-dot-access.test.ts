import path from "node:path";
import { inFile, typedRuleTesterIn } from "../rule-tester.ts";
import { destructureDotAccess } from "./destructure-dot-access.ts";

const fixtureRoot = path.join(import.meta.dirname, "fixtures", "destructure");
const filename = path.join(fixtureRoot, "example.tsx");
const hooks = `import {
  useAction,
  useClient,
  useList,
  useMaybeThing,
  useOwnRef,
  usePair,
  useQueryResult,
  useRef,
  useSignal,
  useThing,
  useUntyped,
  useVariant,
} from "./types";\n`;
const component = (body: string) => `${hooks}function C() { ${body} }`;
const reports = (count: number) =>
  Array.from({ length: count }, () => ({ messageId: "destructure" as const }));

typedRuleTesterIn(fixtureRoot).run("destructure-dot-access", destructureDotAccess, {
  valid: [
    "function C() { const { a, b } = useThing(); return a + b; }",
    "function C() { const thing = useThing(); return thing.a; }",
    "import * as format from './format'; format.money(1); format.date(2);",
    "import { useStack } from './stack'; useStack.getState(); useStack.setState({});",
    "import * as Ui from './ui'; const a = <Ui.Button />; const b = <Ui.Card />;",
    "function C() { const thing = makeThing(); return thing.a + thing.b; }",
    "function C() { const thing = useThing(); return thing[a] + thing[b]; }",
    {
      code: component("const t = useThing(); return t.a + t.b;"),
      options: [{ minCount: 3 }],
    },
    {
      code: component("const signal = useSignal(); return signal.value + signal.value;"),
      options: [{ cellTypes: ["Signal"] }],
    },
    component("const ref = useRef(0); return ref.current + ref.current;"),
    component("const ref = useOwnRef(); return ref.current + ref.current;"),
    component("const maybe = useMaybeThing(); return maybe?.a + maybe?.b;"),
    component("const list = useList(); return list.length + list.at(0);"),
    component("const pair = usePair(); return pair.length + pair.at(0);"),
    component("const action = useAction(); return action.a + action.b;"),
    component("const client = useClient(); client.invalidate(); client.reset();"),
    component("const variant = useVariant(); return variant.kind + variant.a;"),
    component("const thing = useThing(); thing.a = 1; return thing.a + thing.b;"),
    component("let thing = useThing(); thing = useThing(); return thing.a + thing.b;"),
  ].map(inFile(filename)),
  invalid: [
    {
      code: component("const thing = useThing(); return thing.a + thing.b;"),
      errors: reports(2),
    },
    {
      code: component("const query = useQueryResult(); return query.data ?? query.error;"),
      errors: reports(2),
    },
    {
      code: component(
        "const query = useQueryResult(); return query.isPending ? query.error : query.data;",
      ),
      errors: reports(3),
    },
    {
      code: component("const query = useUntyped(); return query.data ?? query.error;"),
      errors: reports(2),
    },
    {
      code: component("const query = useUnresolved(); return query.data ?? query.error;"),
      errors: reports(2),
    },
    {
      code: component("const ui = useThing(); return <><ui.Button /><ui.Card /></>;"),
      errors: reports(2),
    },
    {
      code: component("const signal = useSignal(); return signal.value + signal.value;"),
      errors: reports(2),
    },
  ].map((test) => ({ ...test, filename })),
});
