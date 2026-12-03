import parser from "@typescript-eslint/parser"
import { defineConfig, globalIgnores } from "eslint/config"
// From source: the built plugin does not exist until the package is packed.
import lasertag from "../lasertag/src/eslint/plugin.ts"

export default defineConfig(globalIgnores(["storybook-static/"]), {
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
})
