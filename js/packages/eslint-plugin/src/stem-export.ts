import ts from "typescript";
import { renders } from "./rendered-type.ts";

export type StemExport =
  | { kind: "absent" }
  | { kind: "component" }
  | { kind: "hook" }
  | { kind: "function"; returnedTypeName: string | null }
  | { kind: "type" }
  | { kind: "value" };

const hookName = /^use[A-Z]/;
const anonymousSymbol = /^__/;

export function stemExportOf(program: ts.Program, file: string, stem: string): StemExport {
  const sourceFile = program.getSourceFile(file);
  if (!sourceFile) return { kind: "absent" };
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(sourceFile);
  const exported = moduleSymbol && checker.getExportsOfModule(moduleSymbol).find(named(stem));
  if (!exported) return { kind: "absent" };

  return classify(checker, exported, sourceFile);
}

function named(name: string) {
  return (symbol: ts.Symbol) => symbol.name === name;
}

function classify(checker: ts.TypeChecker, exported: ts.Symbol, location: ts.Node): StemExport {
  if (hookName.test(exported.name)) return { kind: "hook" };
  const target =
    exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
  if (!(target.flags & ts.SymbolFlags.Value)) return { kind: "type" };
  const [signature] = checker.getTypeOfSymbolAtLocation(target, location).getCallSignatures();
  if (!signature) return { kind: "value" };
  const returned = checker.getReturnTypeOfSignature(signature);
  if (renders(checker, returned)) return { kind: "component" };

  return { kind: "function", returnedTypeName: namedTypeOf(returned) };
}

function namedTypeOf(type: ts.Type): string | null {
  const name = (type.aliasSymbol ?? type.getSymbol())?.name;

  return name && !anonymousSymbol.test(name) ? name : null;
}
