import fs from "node:fs";
import path from "node:path";
import { createRule } from "../create-rule.ts";
import { isTest, isTestSupport } from "../test-file.ts";

const testBucket = "__tests__";

export const strandedTest = createRule<[], "stranded">({
  name: "stranded-test",
  meta: {
    type: "suggestion",
    docs: {
      description: "Disallow a test with no file or folder of its name beside it.",
    },
    schema: [],
    messages: {
      stranded:
        "Test '{{basename}}' has no '{{subject}}' beside it. Move it beside the file it tests.",
    },
  },
  defaultOptions: [],
  create(context) {
    const { filename } = context;
    if (!path.isAbsolute(filename)) return {};

    const basename = path.basename(filename);
    if (!isTest(basename)) return {};

    const directory = path.dirname(filename);
    if (directory.split(path.sep).includes(testBucket)) return {};

    const subject = subjectOf(basename);
    if (entriesOf(directory).some((entry) => isSubject(entry, subject))) return {};

    return {
      Program(node) {
        context.report({ node, messageId: "stranded", data: { basename, subject } });
      },
    };
  },
});

function subjectOf(basename: string): string {
  return basename.slice(0, basename.indexOf("."));
}

function entriesOf(directory: string): string[] {
  try {
    return fs.readdirSync(directory);
  } catch {
    return [];
  }
}

function isSubject(entry: string, subject: string): boolean {
  return !isTestSupport(entry) && (entry === subject || entry.startsWith(`${subject}.`));
}
