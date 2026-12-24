import { fileURLToPath } from "node:url"

import { defineConfig } from "vite"

const root = fileURLToPath(new URL(`.`, import.meta.url))

/** The server, as one file with nothing to install beside it. */
export default defineConfig({
	root,
	build: {
		outDir: `${root}dist/server`,
		emptyOutDir: true,
		target: `node24`,
		minify: false,
		ssr: `src/server/main.ts`,
		rollupOptions: { output: { entryFileNames: `disc-press.js` } },
	},
})
