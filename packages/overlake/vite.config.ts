import { readFile } from "node:fs/promises"
import { createRequire } from "node:module"
import path from "node:path"

import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite-plus"

// Vite Plus 1.0 detects only TypeScript 7.0 when choosing its native generator.
const requireFromTypescript = createRequire(
	import.meta.resolve("typescript/package.json"),
)
const typescriptExecutable = path.join(
	path.dirname(
		requireFromTypescript.resolve(
			`@typescript/typescript-${process.platform}-${process.arch}/package.json`,
		),
	),
	"lib",
	process.platform === "win32" ? "tsc.exe" : "tsc",
)

/**
 * Each picture of a still sky is a file of its own, loaded when it is shown. As
 * a data URL it asks nothing of the application's bundler. It has no source
 * map, which would only be the picture again.
 */
const pictures = {
	name: "overlake-pictures",
	async load(id: string) {
		if (!id.endsWith(".webp")) return null
		const picture = await readFile(id, "base64")
		return {
			code: `export default "data:image/webp;base64,${picture}"`,
			map: { mappings: "" as const },
			moduleType: "js" as const,
		}
	},
}

/**
 * The published package. SPA's plugin leaves anything under `node_modules`
 * alone, so an application cannot compile these components itself: they
 * ship compiled. Their stylesheets are gathered into `components.css`,
 * which the JavaScript does not import, so the package loads under SSR too.
 * The page's own stylesheets, and their tokens are copied as they are.
 */
export default defineConfig({
	pack: [
		{
			deps: {
				// tsdown <0.23 compatibility: resolve external dependency subpaths.
				// Remove to preserve subpath imports as written (the new default).
				// https://tsdown.dev/options/dependencies#deps-resolvedepsubpath
				resolveDepSubpath: true,
			},
			clean: true,
			copy: [
				"src/base.css",
				"src/globals.css",
				"src/segnavia.css",
				"src/tokens",
			],
			css: {
				fileName: "components.css",
				inject: false,
				modules: { generateScopedName: "overlake-[name]-[local]" },
				splitting: false,
				target: false,
			},
			dts: {
				generator: "tsgo",
				tsgo: { path: typescriptExecutable },
			},
			entry: {
				index: "src/index.ts",
				icons: "src/icon-library.ts",
				"desk/index": "src/desk/index.ts",
				"foundations/index": "src/foundations/index.ts",
			},
			format: "esm",
			outDir: "dist",
			platform: "neutral",
			plugins: [spa({ include: /\/src\/.*\.tsx$/ }), pictures],
			sourcemap: true,
		},
	],
})
