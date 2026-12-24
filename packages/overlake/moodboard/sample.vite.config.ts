import { fileURLToPath } from "node:url"

import spa from "@atom.io/spa/vite"
import { defineConfig } from "vite"

import { oneFile } from "./vite.config.ts"

/** The round whose samples are built, from `rounds/<round>/sample`. */
const ROUND = 13
const root = fileURLToPath(new URL(`./rounds/${ROUND}/sample`, import.meta.url))

/** Builds a round's samples to one page, which its cards open in a frame. */
export default defineConfig({
	root,
	base: `./`,
	plugins: [
		spa({ include: /\/packages\/overlake\/(src|moodboard)\/.*\.tsx$/ }),
		oneFile,
	],
	build: {
		assetsInlineLimit: 10_000_000,
		cssCodeSplit: false,
		modulePreload: false,
		outDir: `${root}/dist`,
		target: `es2024`,
	},
})
