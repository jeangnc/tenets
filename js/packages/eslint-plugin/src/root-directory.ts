import type { TSESLint } from "@typescript-eslint/utils";

type Context = Readonly<TSESLint.RuleContext<string, readonly unknown[]>>;

export function rootDirectoryOf(context: Context): string {
  return context.languageOptions.parserOptions.tsconfigRootDir ?? context.cwd;
}
