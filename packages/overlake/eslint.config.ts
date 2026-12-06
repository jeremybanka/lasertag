import parser from "@typescript-eslint/parser"
import { defineConfig, globalIgnores } from "eslint/config"
// From source: the built plugin does not exist until the package is packed.
import lasertag from "../lasertag/src/eslint/plugin.ts"

export default defineConfig(
	globalIgnores(["storybook-static/"]),
	{
		// Foundations is shared by every framework's components, so it does not
		// depend on SPA. `spa.ts` is the one adapter, until SPA takes it over.
		files: ["src/foundations/**/*.ts"],
		ignores: ["src/foundations/spa.ts"],
		languageOptions: { parser },
		rules: {
			"no-restricted-imports": [
				"error",
				{
					patterns: [
						{
							group: ["@atom.io/spa", "@atom.io/spa/*"],
							message:
								"overlake/foundations does not depend on SPA; put SPA adapters in src/foundations/spa.ts.",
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
