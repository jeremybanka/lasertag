import assert from "node:assert/strict"
import { globSync, readFileSync } from "node:fs"
import { test } from "node:test"

test(`letter-spacing is banned: spacing belongs to the font`, () => {
	const root = new URL(`../../`, import.meta.url)
	const files = globSync(`{index.html,src/**/*.{css,html,svg,ts,tsx}}`, {
		cwd: root,
	})
	assert.ok(files.includes(`index.html`))
	assert.ok(files.includes(`src/page/DiscPlayer.module.css`))
	for (const file of files) {
		const source = readFileSync(new URL(file, root), `utf8`).replace(
			/\/\*[\s\S]*?\*\//g,
			``,
		)
		assert.doesNotMatch(source, /\bletter-?spacing\b["'`]?\]?\s*[:=,]/i, file)
	}
})
