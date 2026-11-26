import {
  ESLintUtils,
  type ParserServicesWithTypeInformation,
  type TSESLint,
} from "@typescript-eslint/utils";

type Context = Readonly<TSESLint.RuleContext<string, readonly unknown[]>>;

export function typedServicesOf(context: Context): ParserServicesWithTypeInformation {
  const { parserServices } = context.sourceCode;
  if (parserServices?.program && parserServices.esTreeNodeToTSNodeMap) {
    return ESLintUtils.getParserServices(context);
  }

  throw new Error(
    `${context.id} needs type information to lint ${context.filename}; set languageOptions.parserOptions.projectService (or project) for this file.`,
  );
}
