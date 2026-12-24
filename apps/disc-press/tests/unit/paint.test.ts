import assert from "node:assert/strict"
import { test } from "node:test"

import { linesOf, toFourColors } from "../../src/page/paint.ts"

const measure = (text: string): number => text.length * 10

test(`words are broken into lines that fit, and where they say to`, () => {
	assert.deepEqual(linesOf(`one two three`, 80, measure), [`one two`, `three`])
	assert.deepEqual(linesOf(`one\n\ntwo`, 80, measure), [`one`, ``, `two`])
	// One word that is too long is not cut.
	assert.deepEqual(linesOf(`a disestablishment b`, 80, measure), [
		`a`,
		`disestablishment`,
		`b`,
	])
})

test(`a subtitle comes down to the four colors that the format has`, () => {
	const pixels = new Uint8ClampedArray(256 * 4 * 4)
	for (let at = 0; at < pixels.length / 4; at++) {
		const [light, cover] = [at % 256, Math.floor(at / 256) * 85]
		pixels.set([light, light, light, cover], at * 4)
	}
	for (const ground of [`outline`, `plate`] as const) {
		const drawn = pixels.slice()
		toFourColors(drawn, ground)
		const seen = new Set<string>()
		for (let at = 0; at < drawn.length; at += 4)
			seen.add(drawn.slice(at, at + 4).join())
		assert.ok(seen.size <= 4, `${ground}: ${[...seen].join(` `)}`)
		assert.ok(seen.has(`255,255,255,255`))
	}
})
