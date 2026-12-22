import atomIO from "@atom.io/eslint-plugin"
import parser from "@typescript-eslint/parser"
import { defineConfig, globalIgnores } from "eslint/config"
// From source: the built plugin does not exist until the package is packed.
import lasertag from "../lasertag/src/eslint/plugin.ts"

export default defineConfig(
	globalIgnores(["storybook-static/"]),
	{
		files: ["src/**/*.{ts,tsx}", "stories/**/*.{ts,tsx}", "examples/**/*.tsx"],
		languageOptions: {
			parser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		plugins: { "atom.io": atomIO },
		rules: {
			"atom.io/explicit-state-types": "error",
			"atom.io/explicit-transaction-types": "error",
			"no-restricted-syntax": [
				"error",
				{
					selector:
						"CallExpression[callee.name='transaction'] CallExpression[callee.name='get'] > :matches(Identifier[name=/Selectors?$/], MemberExpression[property.name=/^(shown|text|filters)$/]).arguments, CallExpression[callee.property.name='transaction'] CallExpression[callee.name='get'] > Identifier[name=/^(shown|.*Selectors?)$/].arguments",
					message:
						"In atom.io 0.54.22 a selector read inside a transaction answers from before it began, and may keep that answer. Read it outside, and give the transaction what it said.",
				},
			],
		},
	},
	{
		// The library's own keys begin with `overlake`, so that they do not meet
		// an application's in the store they share. The templates' kit makes
		// states for whoever asks, under a key that it is given.
		files: ["stories/**/*.{ts,tsx}", "examples/**/*.tsx"],
		ignores: ["stories/templates/kit/**"],
		languageOptions: {
			parser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		plugins: { "atom.io": atomIO },
		rules: { "atom.io/naming-convention": "error" },
	},
	{
		// A component is in the store of the root it is drawn in, which may be
		// the application's own.
		files: [
			"src/**/*.tsx",
			"src/desk/{command-keys,desk,desk-list,record-list,row-window}.ts",
		],
		languageOptions: { parser },
		rules: {
			"no-restricted-imports": [
				"error",
				{
					paths: [
						{
							name: "atom.io",
							importNames: [
								"disposeState",
								"getState",
								"resetState",
								"runTransaction",
								"setState",
								"subscribe",
							],
							message:
								"This is always atom.io's own store. In a component use useGetter, useSetter or useDisposal; in a desk, its `store`.",
						},
					],
				},
			],
		},
	},
	{
		// Foundations is shared by every framework's components, so it does not
		// depend on SPA.
		files: ["src/foundations/**/*.ts"],
		languageOptions: { parser },
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						{
							group: ["@atom.io/spa", "@atom.io/spa/*"],
							message:
								"overlake/foundations does not depend on SPA, so other frameworks' components can share it.",
						},
					],
				},
			],
		},
	},
	{
		files: ["src/**/*.tsx"],
		languageOptions: {
			parser,
			parserOptions: {
				ecmaFeatures: { jsx: true },
			},
		},
		plugins: {
			lasertag,
		},
		rules: {
			"lasertag/access-css-module-class-only": "error",
			"lasertag/attach-css-class-to-own-tag": "error",
			"lasertag/ban-div": "error",
			"lasertag/export-own-component-only": "error",
			"lasertag/header-main-footer-as-group": "error",
			"lasertag/import-own-css-module-only": "error",
			"lasertag/name-imported-css-module-as-css": "error",
			"lasertag/render-tag-with-own-name": "error",
		},
	},
)
