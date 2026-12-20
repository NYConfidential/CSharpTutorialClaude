import js from "@eslint/js";
import tseslint from "typescript-eslint";
import globals from "globals";
import react from "eslint-plugin-react";
import hooks from "eslint-plugin-react-hooks";
import refresh from "eslint-plugin-react-refresh";
import sort from "eslint-plugin-simple-import-sort";
import unused from "eslint-plugin-unused-imports";
import prettier from "eslint-config-prettier";
import stylistic from "@stylistic/eslint-plugin"; // NEW

export default tseslint.config(
    {
        ignores: ["dist/**", "coverage/**", "node_modules/**", "android/**", "src/core/baseline/**"],
    },
    js.configs.recommended,
    ...tseslint.configs.recommended,
    {
        files: ["**/*.{ts,tsx}"],
        languageOptions: {
            globals: {
                ...globals.browser,
                ...globals.node,
                ...globals.jest,
            },
        },
        plugins: {
            react,
            "react-hooks": hooks,
            "react-refresh": refresh,
            "simple-import-sort": sort,
            "unused-imports": unused,
        },
        settings: {
            react: { version: "detect" },
        },
        rules: {
            ...hooks.configs.recommended.rules,
            "react/jsx-key": "error",
            "react-refresh/only-export-components": ["warn", { allowConstantExport: true }],
            "@typescript-eslint/no-unused-vars": "off",
            "unused-imports/no-unused-imports": "error",
            "unused-imports/no-unused-vars": ["warn", { argsIgnorePattern: "^_" }],
            "simple-import-sort/imports": [
                "error",
                {
                    groups: [["^"]],
                },
            ],
            "simple-import-sort/exports": "warn",
        },
    },
    {
        files: ["**/*.{js,cjs,mjs}"],
        languageOptions: {
            globals: globals.node,
        },
        rules: {
            "@typescript-eslint/no-require-imports": "off",
        },
    },

    // Disable formatting rules conflicting with Prettier.
    prettier,

    // UPDATED: Centralized stylistic rules applied after Prettier.
    {
        files: ["**/*.{js,mjs,cjs,ts,tsx}"],
        plugins: {
            "@stylistic": stylistic,
        },
        rules: {
            // Allow at most one consecutive blank line.
            "@stylistic/no-multiple-empty-lines": [
                "error",
                {
                    max: 1,
                    maxBOF: 0,
                    maxEOF: 0,
                },
            ],

            // NEW: Control blank lines between statements.
            "@stylistic/padding-line-between-statements": [
                "error",

                // Separate consecutive function declarations.
                {
                    blankLine: "always",
                    prev: "function",
                    next: "function",
                },

                // Require a blank line before multiline declarations.
                {
                    blankLine: "always",
                    prev: "*",
                    next: ["multiline-const", "multiline-let", "multiline-var"],
                },

                // Require a blank line after multiline declarations.
                {
                    blankLine: "always",
                    prev: ["multiline-const", "multiline-let", "multiline-var"],
                    next: "*",
                },
            ],
        },
    },
);
