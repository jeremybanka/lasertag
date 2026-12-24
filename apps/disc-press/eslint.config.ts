import atomIO from "@atom.io/eslint-plugin"
import parser from "@typescript-eslint/parser"
import { defineConfig, globalIgnores } from "eslint/config"
// From source: the built plugin does not exist until the package is packed.
import lasertag from "../../packages/lasertag/src/eslint/plugin.ts"

export default defineConfig(
	globalIgnores([`dist/`]),
	{
		files: [`src/page/**/*.{ts,tsx}`],
		languageOptions: {
			parser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		plugins: { "atom.io": atomIO, lasertag },
		rules: {
			"atom.io/explicit-state-types": `error`,
			"atom.io/naming-convention": `error`,
		},
	},
	{
		files: [`src/page/**/*.tsx`],
		ignores: [`src/page/main.tsx`],
		languageOptions: {
			parser,
			parserOptions: { ecmaFeatures: { jsx: true } },
		},
		plugins: { lasertag },
		rules: {
			"lasertag/access-css-module-class-only": `error`,
			"lasertag/attach-css-class-to-own-tag": `error`,
			"lasertag/ban-div": `error`,
			"lasertag/header-main-footer-as-group": `error`,
			"lasertag/import-own-css-module-only": `error`,
			"lasertag/name-imported-css-module-as-css": `error`,
			"lasertag/render-tag-with-own-name": `error`,
		},
	},
)
