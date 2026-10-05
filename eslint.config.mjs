import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

/**
 * Design-system and pricing guards for UI code (DESIGN_DIRECTION §3, TECHNICAL_ARCHITECTURE §6–§7):
 * components must use semantic tokens and the pricing source — never literals.
 */
const HEX = "#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9a-zA-Z])";
const COLOR_FN = "\\b(?:rgba?|hsla?|oklch|oklab|lab|lch)\\(";
const ARBITRARY_COLOR = "(?:^|\\s|:)(?:bg|text|border|ring|fill|stroke|outline|decoration|from|to|via|shadow|accent|caret|divide|placeholder)-\\[(?:#|rgb|hsl|oklch|color:)";
const RUPEE = "₹\\s*\\d";

const literalRules = (pattern, message) => [
  { selector: `Literal[value=/${pattern}/]`, message },
  { selector: `TemplateElement[value.raw=/${pattern}/]`, message },
  { selector: `JSXText[value=/${pattern}/]`, message },
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([".next/**", "out/**", "build/**", "next-env.d.ts", "src/lib/db/migrations/**", ".data/**"]),
  {
    files: ["src/app/**/*.{ts,tsx}", "src/components/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-syntax": [
        "error",
        ...literalRules(HEX, "Use a semantic design token, not a hex colour (DESIGN_DIRECTION §3)."),
        ...literalRules(COLOR_FN, "Use a semantic design token, not a colour function."),
        ...literalRules(ARBITRARY_COLOR, "Arbitrary colour utilities are not allowed; use semantic token utilities."),
        ...literalRules(RUPEE, "Prices must come from the pricing source via <Price>/<Amount>, never literals."),
        { selector: "Property[key.name='fontFamily']", message: "Fonts come from --font-display/body/mono tokens only." },
      ],
    },
  },
  {
    files: ["src/**/*.{ts,tsx}"],
    rules: {
      "no-restricted-imports": [
        "error",
        { patterns: [{ group: ["../../../*"], message: "Use the @/ path alias instead of deep relative imports." }] },
      ],
      "@typescript-eslint/no-unused-vars": ["error", { argsIgnorePattern: "^_", varsIgnorePattern: "^_" }],
    },
  },
]);

export default eslintConfig;
