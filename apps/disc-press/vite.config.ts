import { fileURLToPath } from "node:url"

import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite-plus"

const root = fileURLToPath(new URL(`.`, import.meta.url))

/** The page. Where it is worked on, the server is asked for all the rest. */
export default defineConfig({
	root,
	plugins: [
		// In this workspace overlake is its source, which is compiled with ours.
		spa({ include: /\/(packages\/overlake|disc-press)\/src\/.*\.tsx$/ }),
	],
	build: { outDir: `${root}dist/page`, emptyOutDir: true, target: `es2024` },
	server: {
		port: 4601,
		strictPort: true,
		proxy: {
			"/api": {
				target: process.env[`PRESS_URL`] ?? `http://127.0.0.1:4600`,
				// The server refuses what another page asks, so this one is it.
				changeOrigin: false,
			},
		},
	},
})
