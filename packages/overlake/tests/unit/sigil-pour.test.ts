import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { pourSigil } from "../../src/sigil-pour.ts"
import { sigilToken, uuidBits } from "../../src/sigil-token.ts"
import { namedSigil, sigilPattern } from "../../src/sigils.ts"

const SIZE = 110
const NAMES = [`Wren Okafor`, `Ana Ferreira`, `Lars Holm`, `north approach`]
const patternOf = (name: string) => sigilPattern(namedSigil(name))

type Point = [x: number, y: number]
const linesOf = (path: string): Point[][] =>
	path
		.split(`Z`)
		.filter(Boolean)
		.map((line) =>
			line
				.slice(1)
				.split(`L`)
				.map((point) => point.split(` `).map(Number) as Point),
		)

/** How much ink there is, in cells. A hole runs the other way, and is taken off. */
const inkOf = (path: string): number => {
	let twice = 0
	for (const line of linesOf(path)) {
		line.forEach(([x, y], at) => {
			const [nextX, nextY] = line[(at + 1) % line.length]!
			twice += x * nextY - nextX * y
		})
	}
	return twice / 2 / (SIZE / 11) ** 2
}

void describe(`a sigil that is poured`, () => {
	void test(`comes from nothing, and ends as the sigil`, () => {
		for (const name of NAMES) {
			const pattern = patternOf(name)
			const pour = pourSigil(pattern, SIZE)
			assert.equal(pour(0), ``)
			const cells = pattern.cells.flat().filter(Boolean).length
			// The corners at rest are rounded off, by a tenth of a cell at most.
			const ink = inkOf(pour(1))
			assert.ok(ink > cells * 0.88 && ink < cells * 1.06, `${name}: ${ink}`)
		}
	})
	void test(`never jumps on the way`, () => {
		for (const name of NAMES) {
			const pour = pourSigil(patternOf(name), SIZE)
			let before = 0
			for (let at = 1; at <= 100; at++) {
				const now = inkOf(pour(at / 100))
				// The drop takes a moment to gather. Once there, it is never gone.
				assert.ok(now > 0 || at < 10, `${name} is gone at ${at}`)
				assert.ok(
					Math.abs(now - before) < 7,
					`${name} at ${at}: ${now - before}`,
				)
				before = now
			}
		}
	})
	void test(`is the same in every mirror all the way, so it is never a pinwheel`, () => {
		for (const name of NAMES) {
			const pour = pourSigil(patternOf(name), SIZE)
			for (const at of [0.1, 0.3, 0.45, 0.6, 0.8, 1]) {
				const points = linesOf(pour(at)).flat()
				const has = ([x, y]: Point) =>
					points.some(
						([px, py]) => Math.abs(px - x) < 0.03 && Math.abs(py - y) < 0.03,
					)
				for (const [x, y] of points) {
					assert.ok(has([SIZE - x, y]), `${name} at ${at}: ${x} ${y}`)
					assert.ok(has([y, x]), `${name} at ${at}: ${x} ${y}`)
				}
			}
		}
	})
	void test(`can be one that holds a whole identifier`, () => {
		const bits = uuidBits(`00000000-0000-4000-8000-000000000001`)
		const pour = pourSigil(sigilToken(bits), SIZE)
		assert.notEqual(pour(0.5), ``)
		assert.notEqual(pour(0.5), pour(1))
	})
})
