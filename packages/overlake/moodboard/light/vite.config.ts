import { fileURLToPath } from "node:url"
import { defineConfig } from "vite-plus"
import { oneFile } from "../vite.config.ts"
export default defineConfig({
	root: fileURLToPath(new URL(".", import.meta.url)),
	base: "./",
	plugins: [oneFile],
	build: {
		assetsInlineLimit: 10000000,
		cssCodeSplit: false,
		modulePreload: false,
		target: "es2024",
	},
})
