import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { test } from "node:test"

void test("Overlake leaves letter spacing to the font", () => {
	const root = new URL("../../", import.meta.url)
	const files = globSync(
		"{src,book,stories,examples,skybox,moodboard}/**/*.{css,ts,tsx,html}",
		{
			cwd: root,
			// Preserve the original presentations as they were judged.
			exclude: ["**/dist/**", "moodboard/rounds/{1,2,3,4}/index.html"],
		},
	)
	assert.ok(files.includes("moodboard/light/style.css"))
	for (const file of files) {
		const source = readFileSync(new URL(file, root), "utf8").replace(
			/\/\*[\s\S]*?\*\//g,
			"",
		)
		assert.doesNotMatch(source, /\bletter-?spacing\b["']?\s*[:=,]/i, file)
	}
})
