import js from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  { ignores: ["dist", "coverage", ".cache", ".claude"] },
  js.configs.recommended,
  tseslint.configs.recommended,
  // Tickets are built side by side, so a main file that holds everything makes them clash.
  { files: ["src/main.ts"], rules: { "max-lines": ["error", { max: 150, skipBlankLines: true, skipComments: true }] } },
  { linterOptions: { reportUnusedDisableDirectives: "error" } },
  { files: ["*.config.js"], languageOptions: { globals: { process: "readonly" } } },
);
