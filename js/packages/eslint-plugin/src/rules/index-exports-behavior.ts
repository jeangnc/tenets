import path from "node:path";
import { AST_NODE_TYPES, type TSESLint, type TSESTree } from "@typescript-eslint/utils";
import ts from "typescript";
import { createRule } from "../create-rule.ts";
import { typedServicesOf } from "../typed-services.ts";
import { isPublishedBehavior, resolvedSymbol } from "./type-behavior.ts";

type MessageId = "data" | "bareExportAll";

type Context = Readonly<TSESLint.RuleContext<MessageId, []>>;

type ExportedName = TSESTree.Identifier | TSESTree.StringLiteral;

type Inspection = {
  context: Context;
  checker: ts.TypeChecker;
  tsNodeOf: (node: TSESTree.Node) => ts.Node;
};

const indexFile = /^index\.[cm]?[jt]sx?$/;

export const indexExportsBehavior = createRule<[], MessageId>({
  name: "index-exports-behavior",
  meta: {
    type: "problem",
    docs: {
      description:
        "Disallow an index file that exports data or uses a bare 'export *'; an index exports behavior and types.",
      requiresTypeChecking: true,
    },
    schema: [],
    messages: {
      data: "'{{name}}' is data. A public index exports components, hooks, functions, and types; let the owner render the data or answer the question.",
      bareExportAll:
        "Bare 'export *' hides what crosses the boundary. Name each export, or use 'export * as Name'.",
    },
  },
  defaultOptions: [],
  create(context) {
    if (!indexFile.test(path.basename(context.filename))) return {};

    const services = typedServicesOf(context);
    const inspection: Inspection = {
      context,
      checker: services.program.getTypeChecker(),
      tsNodeOf: (node) => services.esTreeNodeToTSNodeMap.get(node),
    };

    return {
      ExportAllDeclaration(node) {
        if (node.exportKind === "type" || node.parent.type !== AST_NODE_TYPES.Program) return;
        if (node.exported === null) {
          context.report({ node, messageId: "bareExportAll" });

          return;
        }

        inspectExport(inspection, node.exported);
      },
      ExportNamedDeclaration(node) {
        if (node.exportKind === "type" || node.parent.type !== AST_NODE_TYPES.Program) return;

        node.specifiers
          .filter((specifier) => specifier.exportKind !== "type")
          .forEach((specifier) => inspectExport(inspection, specifier.exported));
        declaredIdentifiers(node.declaration).forEach((id) => inspectExport(inspection, id));
      },
      ExportDefaultDeclaration(node) {
        const symbol = defaultExportOf(inspection, node.parent);
        if (symbol !== undefined) inspectSymbol(inspection, node, "default", symbol);
      },
    };
  },
});

function inspectExport(inspection: Inspection, exported: ExportedName) {
  const symbol = inspection.checker.getSymbolAtLocation(inspection.tsNodeOf(exported));
  if (symbol !== undefined) inspectSymbol(inspection, exported, nameOf(exported), symbol);
}

function nameOf(exported: ExportedName) {
  return exported.type === AST_NODE_TYPES.Identifier ? exported.name : exported.value;
}

function inspectSymbol(
  { context, checker }: Inspection,
  node: TSESTree.Node,
  name: string,
  symbol: ts.Symbol,
) {
  const value = valueOf(checker, symbol);
  if (value === undefined) return;

  const type = checker.getTypeOfSymbol(value);
  if (isTypesOnlyModule(value, type)) return;
  if (isPublishedBehavior(checker, type)) return;

  context.report({ node, messageId: "data", data: { name } });
}

function valueOf(checker: ts.TypeChecker, symbol: ts.Symbol): ts.Symbol | undefined {
  const target = resolvedSymbol(checker, symbol);

  return target.flags & ts.SymbolFlags.Value ? target : undefined;
}

function isTypesOnlyModule(symbol: ts.Symbol, type: ts.Type) {
  return Boolean(symbol.flags & ts.SymbolFlags.Module) && type.getProperties().length === 0;
}

function declaredIdentifiers(
  declaration: TSESTree.ExportNamedDeclaration["declaration"],
): TSESTree.Identifier[] {
  if (declaration === null) return [];
  if (declaration.type === AST_NODE_TYPES.VariableDeclaration) {
    return declaration.declarations.flatMap(({ id }) => boundIdentifiers(id));
  }
  if (
    declaration.type === AST_NODE_TYPES.FunctionDeclaration ||
    declaration.type === AST_NODE_TYPES.ClassDeclaration ||
    declaration.type === AST_NODE_TYPES.TSEnumDeclaration
  ) {
    return declaration.id === null ? [] : [declaration.id];
  }
  if (declaration.type === AST_NODE_TYPES.TSModuleDeclaration) {
    return declaration.id.type === AST_NODE_TYPES.Identifier ? [declaration.id] : [];
  }

  return [];
}

function boundIdentifiers(pattern: TSESTree.Node | null): TSESTree.Identifier[] {
  if (pattern === null) return [];

  switch (pattern.type) {
    case AST_NODE_TYPES.Identifier:
      return [pattern];
    case AST_NODE_TYPES.ObjectPattern:
      return pattern.properties.flatMap(boundIdentifiers);
    case AST_NODE_TYPES.Property:
      return boundIdentifiers(pattern.value);
    case AST_NODE_TYPES.ArrayPattern:
      return pattern.elements.flatMap(boundIdentifiers);
    case AST_NODE_TYPES.RestElement:
      return boundIdentifiers(pattern.argument);
    case AST_NODE_TYPES.AssignmentPattern:
      return boundIdentifiers(pattern.left);
    default:
      return [];
  }
}

function defaultExportOf({ checker, tsNodeOf }: Inspection, module: TSESTree.Node) {
  const symbol = checker.getSymbolAtLocation(tsNodeOf(module));

  return symbol && checker.getExportsOfModule(symbol).find(({ name }) => name === "default");
}
