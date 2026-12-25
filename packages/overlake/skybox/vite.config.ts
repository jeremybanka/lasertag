import { fileURLToPath } from "node:url"
import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite-plus"

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url))

export default defineConfig({
	plugins: [spa({ include: /\/(src|stories)\/.*\.tsx$/ })],
	build: {
		rollupOptions: { input: [local("index.html"), local("designs.html")] },
	},
})
