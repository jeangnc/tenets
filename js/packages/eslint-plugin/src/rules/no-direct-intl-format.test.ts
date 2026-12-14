import { ruleTester } from "../rule-tester.ts";
import { noDirectIntlFormat } from "./no-direct-intl-format.ts";

ruleTester.run("no-direct-intl-format", noDirectIntlFormat, {
  valid: [
    "formatMoney(amount);",
    "Intl.getCanonicalLocales('en-US');",
    "Intl.supportedValuesOf('currency');",
    "new Intl['NumberFormat']('en-US');",
    "new NumberFormat('en-US');",
    "new Formatter.NumberFormat('en-US');",
    {
      name: "a file inside the formatters directory",
      code: "new Intl.NumberFormat('en-US');",
      filename: "src/lib/format/money.ts",
      options: [{ formatters: "src/lib/format" }],
    },
    {
      name: "the formatters module itself",
      code: "new Intl.NumberFormat('en-US');",
      filename: "src/lib/format.ts",
      options: [{ formatters: "src/lib/format" }],
    },
  ],
  invalid: [
    {
      code: "new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });",
      errors: [{ messageId: "direct", data: { format: "NumberFormat" } }],
    },
    {
      code: "Intl.DateTimeFormat('en-US').format(date);",
      errors: [{ messageId: "direct", data: { format: "DateTimeFormat" } }],
    },
    ...["RelativeTimeFormat", "ListFormat", "PluralRules", "Collator", "Segmenter"].map(
      (format) => ({
        code: `new Intl.${format}('en');`,
        errors: [{ messageId: "direct" as const, data: { format } }],
      }),
    ),
    {
      name: "a file outside the formatters module",
      code: "new Intl.NumberFormat('en-US');",
      filename: "src/features/ledger/total.ts",
      options: [{ formatters: "src/lib/format" }],
      errors: [
        {
          messageId: "directWithFormatters",
          data: { format: "NumberFormat", formatters: "src/lib/format" },
        },
      ],
    },
    {
      name: "a sibling whose name only starts like the formatters module",
      code: "new Intl.NumberFormat('en-US');",
      filename: "src/lib/formatting.ts",
      options: [{ formatters: "src/lib/format" }],
      errors: [{ messageId: "directWithFormatters" }],
    },
  ],
});
