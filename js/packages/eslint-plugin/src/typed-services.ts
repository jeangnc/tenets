import {
  ESLintUtils,
  type ParserServicesWithTypeInformation,
  type TSESLint,
} from "@typescript-eslint/utils";

type Context = Readonly<TSESLint.RuleContext<string, readonly unknown[]>>;

export function typedServicesOf(context: Context, rule: string): ParserServicesWithTypeInformation {
  const services = ESLintUtils.getParserServices(context, true);
  if (services.program) return services;

  throw new Error(
    `${rule} needs type information to lint ${context.filename}; set languageOptions.parserOptions.projectService (or project) for this file.`,
  );
}
