import { fileURLToPath } from "node:url"

import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite-plus"

const root = fileURLToPath(new URL(`.`, import.meta.url))

export default defineConfig({
	root,
	base: `./`,
	plugins: [
		spa({ include: /\/packages\/overlake\/(src|stories|book)\/.*\.tsx$/ }),
	],
	build: { outDir: `${root}dist`, emptyOutDir: true, target: `es2024` },
	server: { host: true, port: 6020, strictPort: true },
})
