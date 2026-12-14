import ts from "typescript";

const renderedType = /(?:^|\.)(?:JSX\.Element|ReactElement|ReactNode|ReactPortal)$/;

export function renders(checker: ts.TypeChecker, type: ts.Type) {
  return [type, ...constituentsOf(type)].some((constituent) => {
    const symbol = constituent.aliasSymbol ?? constituent.getSymbol();

    return symbol !== undefined && renderedType.test(checker.getFullyQualifiedName(symbol));
  });
}

export function constituentsOf(type: ts.Type) {
  return type.isUnion() ? type.types : [type];
}
