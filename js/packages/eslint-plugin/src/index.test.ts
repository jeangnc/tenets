import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { type Linter as LinterTypes, Linter } from "eslint";
import { describe, expect, it } from "vitest";
import tenets from "./index.ts";

const docsDirectory = fileURLToPath(new URL("../../../../docs/rules/", import.meta.url));
const javascriptFiles: LinterTypes.Config = { files: ["**/*.js"] };

function lint(code: string, config: LinterTypes.Config) {
  return new Linter({ configType: "flat" }).verify(code, [javascriptFiles, config], "src/value.js");
}

describe("eslint-plugin-tenets", () => {
  it.each(Object.keys(tenets.rules))("documents the %s rule", (name) => {
    expect(existsSync(`${docsDirectory}${name}.md`)).toBe(true);
  });

  it("enables every rule through the recommended preset", () => {
    expect(Object.keys(tenets.configs.recommended.rules ?? {}).sort()).toEqual(
      Object.keys(tenets.rules).map((name) => `tenets/${name}`).sort(),
    );
  });

  it.each(Object.entries(tenets.configs).filter(([name]) => !["recommended", "typed"].includes(name)))(
    "loads the %s preset without configuration errors",
    (_name, config) => {
      expect(lint("export const value = 1;\n", config)).toEqual([]);
    },
  );

  it("reports a direct Intl format through the recommended preset", () => {
    const typedRules = Object.keys(tenets.configs.typed.rules ?? {});
    const untypedRules = Object.fromEntries(
      Object.entries(tenets.configs.recommended.rules ?? {}).filter(([name]) => !typedRules.includes(name)),
    );
    const messages = lint("new Intl.NumberFormat('en-US');\n", { ...tenets.configs.recommended, rules: untypedRules });
    expect(messages.map(({ ruleId }) => ruleId)).toEqual(["tenets/no-direct-intl-format"]);
  });
});
