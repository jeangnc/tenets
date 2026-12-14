import type { TSESLint, TSESTree } from "@typescript-eslint/utils";
import { createRule } from "../create-rule.ts";
import { typedServicesOf } from "../typed-services.ts";
import { cellTypesSchema, isDestructurable, propertyNameOf } from "./destructurable.ts";

type Options = [{ minCount?: number; cellTypes?: string[] }];
type Variable = TSESLint.Scope.Variable;
type Scope = TSESLint.Scope.Scope;
type MemberAccess = TSESTree.MemberExpression | TSESTree.JSXMemberExpression;

export const destructureDotAccess = createRule<Options, "destructure">({
  name: "destructure-dot-access",
  meta: {
    type: "suggestion",
    docs: {
      description:
        "Destructure hook returns at the top of the function instead of dot-accessing them at call sites.",
      requiresTypeChecking: true,
    },
    schema: [
      {
        type: "object",
        properties: { minCount: { type: "integer", minimum: 2 }, cellTypes: cellTypesSchema },
        additionalProperties: false,
      },
    ],
    messages: {
      destructure:
        "'{{name}}' is dot-accessed {{count}} times. Destructure at the top of the function instead.",
    },
  },
  defaultOptions: [{ minCount: 2 }],
  create(context, [{ minCount = 2, cellTypes = [] }]) {
    const services = typedServicesOf(context);

    function reportIfRepeated(variable: Variable) {
      const accesses = memberAccessesOf(variable);
      if (accesses.length < minCount) return;
      const properties = accesses.map(propertyNameOf);
      if (!isDestructurable({ variable, properties, services, cellTypes })) return;
      for (const access of accesses) {
        context.report({
          node: access,
          messageId: "destructure",
          data: { name: variable.name, count: String(accesses.length) },
        });
      }
    }

    function walk(scope: Scope) {
      scope.variables.filter(isTracked).forEach(reportIfRepeated);
      scope.childScopes.forEach(walk);
    }

    return {
      "Program:exit"(node) {
        walk(context.sourceCode.getScope(node));
      },
    };
  },
});

function memberAccessesOf(variable: Variable): MemberAccess[] {
  return variable.references.flatMap<MemberAccess>(({ identifier }) => {
    const parent = identifier.parent;
    if (parent?.type === "MemberExpression" && parent.object === identifier && !parent.computed) {
      return [parent];
    }
    if (parent?.type === "JSXMemberExpression" && parent.object === identifier) return [parent];
    return [];
  });
}

function isTracked(variable: Variable): boolean {
  const definition = variable.defs[0];
  if (definition?.type !== "Variable" || definition.node.id.type !== "Identifier") return false;
  const hook = calleeName(definition.node.init);
  return hook !== null && /^use[A-Z]/.test(hook);
}

function calleeName(init: TSESTree.Expression | null): string | null {
  if (init?.type !== "CallExpression") return null;
  const { callee } = init;
  if (callee.type === "Identifier") return callee.name;
  if (
    callee.type === "MemberExpression" &&
    !callee.computed &&
    callee.property.type === "Identifier"
  ) {
    return callee.property.name;
  }
  return null;
}
