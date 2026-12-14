import { RuleTester } from "@typescript-eslint/rule-tester";

export const ruleTester = new RuleTester({
  languageOptions: { parserOptions: { ecmaFeatures: { jsx: true } } },
});

export function typedRuleTesterIn(tsconfigRootDir: string) {
  return new RuleTester({
    languageOptions: {
      parserOptions: { ecmaFeatures: { jsx: true }, projectService: true, tsconfigRootDir },
    },
  });
}

export const inFile =
  (filename: string) =>
  <Test extends { code: string }>(test: string | Test) =>
    typeof test === "string" ? { code: test, filename } : { ...test, filename };
