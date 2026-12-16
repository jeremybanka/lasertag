import { fileURLToPath } from "node:url"
import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite"

const local = (path: string) => fileURLToPath(new URL(path, import.meta.url))

// Only the study server swaps painters. The library and Storybook keep theirs.
export default defineConfig({
	plugins: [spa({ include: /\/(src|stories)\/.*\.tsx$/ })],
	resolve: {
		alias: [
			{ find: /^\.\/sky-windows\.ts$/, replacement: local("windows.ts") },
		],
	},
	build: {
		rollupOptions: { input: [local("index.html"), local("designs.html")] },
	},
})
