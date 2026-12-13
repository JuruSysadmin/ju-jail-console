import a11y from "eslint-plugin-jsx-a11y";
import importX from "eslint-plugin-import-x";
import react from "eslint-plugin-react";
import reactHooks from "eslint-plugin-react-hooks";
import sonarjs from "eslint-plugin-sonarjs";
import unicorn from "eslint-plugin-unicorn";
import tseslint from "typescript-eslint";

const tsFiles = ["**/*.ts", "**/*.tsx"];
const tsxFiles = ["**/*.tsx"];
const jsFiles = ["**/*.mjs", "**/*.js"];
const allCodeFiles = [...tsFiles, ...jsFiles];

const coreComplexityRules = {
  complexity: ["error", 10],
  "max-depth": ["error", 3],
  "max-params": ["error", 4],
  "max-lines": ["error", { max: 400, skipBlankLines: true, skipComments: true }],
  "max-lines-per-function": [
    "error",
    { max: 80, skipBlankLines: true, skipComments: true },
  ],
};

const typescriptRules = {
  "@typescript-eslint/no-explicit-any": "error",
  "@typescript-eslint/no-floating-promises": "error",
  "@typescript-eslint/await-thenable": "error",
  "@typescript-eslint/no-misused-promises": "error",
  "@typescript-eslint/no-unnecessary-condition": "error",
  "@typescript-eslint/switch-exhaustiveness-check": "error",
  "@typescript-eslint/no-non-null-assertion": "error",
  "@typescript-eslint/consistent-type-assertions": [
    "error",
    { assertionStyle: "never" },
  ],
  "@typescript-eslint/ban-ts-comment": [
    "error",
    {
      "ts-ignore": true,
      "ts-nocheck": true,
      "ts-expect-error": "allow-with-description",
      minimumDescriptionLength: 10,
    },
  ],
  "@typescript-eslint/no-redundant-type-constituents": "error",
  "@typescript-eslint/no-unnecessary-type-assertion": "error",
  "@typescript-eslint/prefer-nullish-coalescing": "error",
  "@typescript-eslint/prefer-optional-chain": "error",
  "@typescript-eslint/restrict-plus-operands": "error",
  "@typescript-eslint/no-base-to-string": "error",
  "no-console": "error",
  "no-warning-comments": [
    "error",
    { terms: ["todo", "fixme", "xxx"], location: "start" },
  ],
};

export default [
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      "dist/**",
      "next-env.d.ts",
      "tsconfig.tsbuildinfo",
    ],
  },

  // Type-aware TypeScript (strict preset) for application code.
  ...tseslint.configs.strictTypeChecked.map((config) => ({
    ...config,
    files: tsFiles,
  })),
  {
    files: tsFiles,
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    settings: {
      react: { version: "detect" },
    },
    rules: {
      ...coreComplexityRules,
      ...typescriptRules,
    },
  },

  // React presets (automatic runtime, no React import needed).
  {
    ...react.configs.flat.recommended,
    files: tsxFiles,
    rules: {
      ...react.configs.flat.recommended.rules,
      "react/no-danger": "error",
      "react/no-array-index-key": "error",
      "react/no-unstable-nested-components": "error",
      "react/self-closing-comp": "error",
    },
  },
  { ...react.configs.flat["jsx-runtime"], files: tsxFiles },

  // React Compiler-era hooks rules (includes rules-of-hooks/exhaustive-deps).
  {
    ...reactHooks.configs.flat["recommended-latest"],
    files: tsFiles,
    rules: {
      ...reactHooks.configs.flat["recommended-latest"].rules,
      "react-hooks/rules-of-hooks": "error",
      "react-hooks/exhaustive-deps": "error",
    },
  },

  { ...a11y.flatConfigs.recommended, files: tsxFiles },

  {
    ...sonarjs.configs.recommended,
    files: tsFiles,
    rules: {
      ...sonarjs.configs.recommended.rules,
      "sonarjs/cognitive-complexity": ["error", 15],
    },
  },

  {
    ...unicorn.configs["flat/recommended"],
    files: allCodeFiles,
    rules: {
      ...unicorn.configs["flat/recommended"].rules,
      // null is part of the external contracts consumed here (zod nullable
      // API payloads, D1 rows, Fluent prop types); banning it would force
      // lossy conversions at every boundary.
      "unicorn/no-null": "off",
      // Project convention: PascalCase file names for React components,
      // kebab-case for everything else.
      "unicorn/filename-case": [
        "error",
        { cases: { kebabCase: true, pascalCase: true } },
      ],
      // Project convention: catch parameters are named `cause` (the caught
      // value is inspected and rethrown/chained, not assumed to be Error).
      "unicorn/catch-error-name": ["error", { name: "cause" }],
    },
  },

  { ...importX.flatConfigs.typescript, files: tsFiles },
  {
    ...importX.flatConfigs.recommended,
    files: tsFiles,
    rules: {
      ...importX.flatConfigs.recommended.rules,
      "import-x/no-cycle": "error",
      "import-x/no-duplicates": "error",
      "import-x/no-self-import": "error",
    },
  },

  // Boundaries: UI shell/home components must not pull server-only modules.
  {
    files: [
      "src/features/shell/**/*.tsx",
      "src/features/home/**/*.tsx",
      "src/features/sandboxes/*Form.tsx",
      "src/features/sandboxes/SandboxListPage.tsx",
    ],
    rules: {
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: [
                "@/shared/ju-jail/server",
                "**/shared/ju-jail/server",
                "@/shared/d1/*",
                "**/shared/d1/*",
                "**/credentials-path*",
                "**/features/auth/authorization*",
              ],
              message:
                "Server-only modules must not be imported by UI components. Go through a Route Handler or server action.",
            },
          ],
        },
      ],
    },
  },

  // Plain JS/MJS tooling files: no type information available.
  { ...tseslint.configs.disableTypeChecked, files: jsFiles },
  {
    files: jsFiles,
    languageOptions: {
      parserOptions: {
        projectService: false,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      ...coreComplexityRules,
      "no-console": "off",
    },
  },
];
