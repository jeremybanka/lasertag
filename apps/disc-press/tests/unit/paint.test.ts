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

/** Every cover that letters can have, with every one that a ground can. */
function sheets(): [Uint8ClampedArray, Uint8ClampedArray] {
	const letters = new Uint8ClampedArray(256 * 256 * 4)
	const ground = new Uint8ClampedArray(256 * 256 * 4)
	for (let at = 0; at < 256 * 256; at++) {
		letters[at * 4 + 3] = at >> 8
		ground[at * 4 + 3] = at % 256
	}
	return [letters, ground]
}

function colorsOf(pixels: Uint8ClampedArray): Set<string> {
	const seen = new Set<string>()
	for (let at = 0; at < pixels.length; at += 4)
		seen.add(pixels.slice(at, at + 4).join())
	return seen
}

test(`a subtitle comes down to the four colors that the format has`, () => {
	const [letters, ground] = sheets()
	for (const blur of [0, 12])
		for (const cover of [0, 3, 60, 100])
			for (const color of [`#000000`, `#f472b6`]) {
				const seen = colorsOf(
					toFourColors(letters, ground, { blur, color, cover }, 256),
				)
				const said = [...seen].join(` `)
				assert.ok(seen.size <= 4, `${blur} ${cover} ${color}: ${said}`)
				assert.ok(seen.has(`255,255,255,255`))
				assert.ok(seen.has(`0,0,0,0`))
				// A disc has 16 strengths of each, which are 17 apart.
				for (const each of seen)
					assert.equal(Number(each.split(`,`)[3]) % 17, 0, said)
			}
})

test(`a soft shadow is as dark as it was drawn, taken over an area`, () => {
	const letters = new Uint8ClampedArray(64 * 64 * 4)
	for (const share of [0.1, 0.25, 0.5, 0.8, 1]) {
		const ground = new Uint8ClampedArray(64 * 64 * 4).fill(share * 255)
		const drawn = toFourColors(
			letters,
			ground,
			{ blur: 8, color: `#000000`, cover: 100 },
			64,
		)
		let sum = 0
		for (let at = 3; at < drawn.length; at += 4) sum += drawn[at]! / 255
		assert.ok(Math.abs(sum / (64 * 64) - share) < 0.04, `${share}`)
	}
})

test(`no row of a soft shadow has more in it than a disc has room for`, () => {
	const letters = new Uint8ClampedArray(720 * 8 * 4)
	const ground = new Uint8ClampedArray(720 * 8 * 4)
	for (const share of [0.1, 0.25, 0.4, 0.75])
		for (const striped of [false, true]) {
			for (let at = 0; at < 720 * 8; at++) {
				letters[at * 4 + 3] = striped && at % 9 === 0 ? 255 : 0
				ground[at * 4 + 3] = share * 255
			}
			const drawn = toFourColors(
				letters,
				ground,
				{ blur: 9, color: `#000000`, cover: 100 },
				720,
			)
			for (let y = 0; y < 8; y++) {
				let runs = 0
				for (let x = 0; x < 720; x++) {
					const at = (y * 720 + x) * 4
					const same = [0, 3].every(
						(part) => drawn[at + part] === drawn[at + part - 4],
					)
					if (x === 0 || !same) runs++
				}
				// The shortest run is four bits, and a row is 1440 at most.
				assert.ok(runs * 4 <= 1440, `${share}: ${runs} runs`)
			}
		}
})
