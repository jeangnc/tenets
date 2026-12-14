import {
  type ParserServicesWithTypeInformation,
  type TSESLint,
  type TSESTree,
} from "@typescript-eslint/utils";
import ts from "typescript";

type Variable = TSESLint.Scope.Variable;

type Candidate = {
  variable: Variable;
  properties: readonly string[];
  services: ParserServicesWithTypeInformation;
  cellTypes: readonly string[];
};

const defaultCellTypes = ["RefObject", "MutableRefObject", "SharedValue"];
const nullish = ts.TypeFlags.Null | ts.TypeFlags.Undefined | ts.TypeFlags.Void;
const unresolved = ts.TypeFlags.Any | ts.TypeFlags.Unknown;

export const cellTypesSchema = {
  type: "array",
  items: { type: "string", minLength: 1 },
  uniqueItems: true,
} as const;

export function isDestructurable(candidate: Candidate): boolean {
  const { variable, properties, services, cellTypes } = candidate;
  if (isWrittenThrough(variable)) return false;
  const type = declaredTypeOf(variable, services);
  if (type === null || type.flags & unresolved) return true;
  const checker = services.program.getTypeChecker();
  const constituents = type.isUnion() ? type.types : [type];
  const cells = new Set([...defaultCellTypes, ...cellTypes]);
  if (constituents.some((constituent) => isUndestructurable(checker, constituent, cells))) {
    return false;
  }
  if (constituents.length === 1) return true;
  return constituents.every((constituent) =>
    properties.every((property) => hasProperty(checker, constituent, property)),
  );
}

export function propertyNameOf({
  property,
}: TSESTree.MemberExpression | TSESTree.JSXMemberExpression): string {
  return property.type === "Identifier" || property.type === "JSXIdentifier" ? property.name : "";
}

function isWrittenThrough(variable: Variable): boolean {
  return variable.references.some(
    (reference) => (reference.isWrite() && !reference.init) || isMemberWrite(reference.identifier),
  );
}

function isMemberWrite(identifier: TSESTree.Identifier | TSESTree.JSXIdentifier): boolean {
  let access: TSESTree.Node = identifier;
  while (access.parent?.type === "MemberExpression" && access.parent.object === access) {
    access = access.parent;
  }
  const { parent } = access;
  if (access === identifier || !parent) return false;
  return (
    (parent.type === "AssignmentExpression" && parent.left === access) ||
    parent.type === "UpdateExpression" ||
    (parent.type === "UnaryExpression" && parent.operator === "delete")
  );
}

function declaredTypeOf(
  variable: Variable,
  services: ParserServicesWithTypeInformation,
): ts.Type | null {
  const name = variable.defs[0]?.name;
  if (!name) return null;
  return services.program
    .getTypeChecker()
    .getTypeAtLocation(services.esTreeNodeToTSNodeMap.get(name));
}

function isUndestructurable(
  checker: ts.TypeChecker,
  type: ts.Type,
  cells: ReadonlySet<string>,
): boolean {
  return (
    Boolean(type.flags & nullish) ||
    checker.isArrayType(type) ||
    checker.isTupleType(type) ||
    type.getCallSignatures().length > 0 ||
    Boolean((type.symbol?.flags ?? 0) & ts.SymbolFlags.Class) ||
    [type.aliasSymbol?.name, type.symbol?.name].some((name) => name && cells.has(name))
  );
}

function hasProperty(checker: ts.TypeChecker, type: ts.Type, property: string): boolean {
  return checker.getPropertyOfType(checker.getApparentType(type), property) !== undefined;
}
