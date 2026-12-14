import ts from "typescript";

type ObjectVerdict = (checker: ts.TypeChecker, type: ts.Type, depth: number) => boolean;

const memberDepth = 3;
const scalarFlags =
  ts.TypeFlags.StringLike |
  ts.TypeFlags.NumberLike |
  ts.TypeFlags.BigIntLike |
  ts.TypeFlags.BooleanLike |
  ts.TypeFlags.ESSymbolLike |
  ts.TypeFlags.EnumLike |
  ts.TypeFlags.Null |
  ts.TypeFlags.Undefined |
  ts.TypeFlags.Void;
const hiddenModifiers = ts.ModifierFlags.Private | ts.ModifierFlags.Protected;
const iteratorKeyPrefix = "__@iterator@";
const readonlyCheckFlag = 8;
const { getCheckFlags } = ts as unknown as { getCheckFlags(symbol: ts.Symbol): number };

export function isPublishedBehavior(checker: ts.TypeChecker, type: ts.Type) {
  return isBehavior(checker, type, memberDepth, isNamespaceOrHandle);
}

export function resolvedSymbol(checker: ts.TypeChecker, symbol: ts.Symbol) {
  return symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;
}

function isBehavior(
  checker: ts.TypeChecker,
  type: ts.Type,
  depth: number,
  isObjectBehavior: ObjectVerdict,
): boolean {
  if (isUntyped(type)) return true;
  if (type.isUnion()) {
    return withoutUndefined(type).every((member) =>
      isBehavior(checker, member, depth, isObjectBehavior),
    );
  }
  if (isContext(type)) return false;
  if (isCallable(type)) return true;
  if (isScalar(type) || isCollection(checker, type)) return false;

  return isObjectBehavior(checker, type, depth);
}

function isNamespaceOrHandle(checker: ts.TypeChecker, type: ts.Type, depth: number) {
  return isNamespace(checker, type, depth) || isHandle(checker, type);
}

function isNamespace(checker: ts.TypeChecker, type: ts.Type, depth: number): boolean {
  if (depth === 0) return false;

  const members = exposedMembers(checker, type);

  return (
    members.some(isRequired) &&
    members.every((member) =>
      isBehavior(checker, checker.getTypeOfSymbol(member), depth - 1, isNamespace),
    )
  );
}

function isHandle(checker: ts.TypeChecker, type: ts.Type) {
  const members = exposedMembers(checker, type);

  return (
    members.some((member) => isRequired(member) && isCallable(checker.getTypeOfSymbol(member))) &&
    members.every((member) => isHandleMember(checker, member))
  );
}

function isHandleMember(checker: ts.TypeChecker, member: ts.Symbol) {
  const type = checker.getTypeOfSymbol(member);

  return isUntyped(type) || isOptionallyCallable(type) || (isReadonly(member) && isScalar(type));
}

function isOptionallyCallable(type: ts.Type) {
  return isCallable(type) || (type.isUnion() && withoutUndefined(type).every(isCallable));
}

function withoutUndefined(union: ts.UnionType) {
  return union.types.filter((member) => !(member.flags & ts.TypeFlags.Undefined));
}

function isRequired(member: ts.Symbol) {
  return !(member.flags & ts.SymbolFlags.Optional);
}

function isReadonly(member: ts.Symbol) {
  return (
    Boolean(getCheckFlags(member) & readonlyCheckFlag) ||
    (member.declarations ?? []).some(
      (declaration) => ts.getCombinedModifierFlags(declaration) & ts.ModifierFlags.Readonly,
    )
  );
}

function isUntyped(type: ts.Type) {
  return Boolean(type.flags & ts.TypeFlags.Any);
}

function isContext(type: ts.Type) {
  return type.getProperty("Provider") !== undefined && type.getProperty("Consumer") !== undefined;
}

function isCallable(type: ts.Type) {
  return type.getCallSignatures().length > 0 || type.getConstructSignatures().length > 0;
}

function isScalar(type: ts.Type): boolean {
  return Boolean(type.flags & scalarFlags) || (type.isIntersection() && type.types.some(isScalar));
}

function isCollection(checker: ts.TypeChecker, type: ts.Type) {
  return (
    checker.getIndexInfosOfType(type).length > 0 ||
    type.getProperties().some((member) => `${member.escapedName}`.startsWith(iteratorKeyPrefix))
  );
}

function exposedMembers(checker: ts.TypeChecker, type: ts.Type) {
  return type
    .getProperties()
    .filter(
      (member) =>
        !(member.declarations ?? []).some((declaration) => isUnexposed(checker, declaration)),
    );
}

function isUnexposed(checker: ts.TypeChecker, declaration: ts.Declaration) {
  const name = ts.getNameOfDeclaration(declaration);

  return (
    Boolean(ts.getCombinedModifierFlags(declaration) & hiddenModifiers) ||
    (name !== undefined && ts.isPrivateIdentifier(name)) ||
    (name !== undefined &&
      ts.isComputedPropertyName(name) &&
      isUnexportedSymbolKey(checker, name.expression))
  );
}

function isUnexportedSymbolKey(checker: ts.TypeChecker, key: ts.Expression) {
  const symbol = checker.getSymbolAtLocation(key);
  if (symbol === undefined) return false;

  const declared = resolvedSymbol(checker, symbol);
  if (!(checker.getTypeOfSymbol(declared).flags & ts.TypeFlags.UniqueESSymbol)) return false;

  const file = declared.declarations?.[0]?.getSourceFile();
  const module = file && checker.getSymbolAtLocation(file);
  if (module === undefined) return false;

  return !checker
    .getExportsOfModule(module)
    .some((exported) => resolvedSymbol(checker, exported) === declared);
}
