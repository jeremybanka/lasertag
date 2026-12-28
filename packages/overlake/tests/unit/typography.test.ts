import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { test } from "node:test"

void test("letter-spacing is banned: spacing belongs to the font", () => {
	const root = new URL("../../", import.meta.url)
	const files = globSync(
		"{.storybook/,}**/*.{astro,css,html,js,mjs,svg,ts,tsx}",
		{
			cwd: root,
			exclude: [
				"**/{node_modules,dist,storybook-static}/**",
				// Preserve the original presentations as they were judged.
				"moodboard/rounds/{1,2,3,4}/index.html",
			],
		},
	)
	assert.ok(files.includes("moodboard/light/style.css"))
	assert.ok(files.includes("src/PageHeader.module.css"))
	assert.ok(files.some((file) => file.startsWith("templates/")))
	for (const file of files) {
		const source = readFileSync(new URL(file, root), "utf8").replace(
			/\/\*[\s\S]*?\*\//g,
			"",
		)
		assert.doesNotMatch(source, /\bletter-?spacing\b["'`]?\]?\s*[:=,]/i, file)
	}
})
