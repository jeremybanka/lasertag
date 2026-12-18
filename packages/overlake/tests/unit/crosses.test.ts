import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { crossPath } from "../../src/crosses.ts"

const box = { width: 300, height: 200, size: 20, stroke: 2 }
/** The corner each cross starts from, as its center in the box. */
const centers = (path: string) =>
	[...path.matchAll(/M([\d.]+) ([\d.]+)/g)].map(([, x, y]) => [
		Number(x) - 9,
		Number(y),
	])

void describe(`crosses`, () => {
	void test(`stand from edge to edge, by count`, () => {
		assert.deepEqual(centers(crossPath({ ...box, columns: 2, rows: 2 })), [
			[0, 0],
			[300, 0],
			[0, 200],
			[300, 200],
		])
		assert.equal(centers(crossPath({ ...box, columns: 3, rows: 3 })).length, 9)
	})
	void test(`one row stands in the middle, as the ends of a band`, () => {
		assert.deepEqual(centers(crossPath({ ...box, columns: 2, rows: 1 })), [
			[0, 100],
			[300, 100],
		])
	})
	void test(`a field keeps its pitch and its middle`, () => {
		const field = centers(crossPath({ ...box, columns: 2, rows: 2, pitch: 64 }))
		assert.equal(field.length, 4 * 3)
		const xs = field.map(([x = 0]) => x)
		assert.equal((Math.min(...xs) + Math.max(...xs)) / 2, 150)
		assert.equal(xs[1]! - xs[0]!, 64)
	})
	void test(`told where it is, every stroke starts on a whole pixel`, () => {
		const origin = [91.83, 288.4] as const
		const path = crossPath({
			width: 734.72,
			height: 432.3,
			columns: 3,
			rows: 3,
			size: 28,
			stroke: 2,
			origin,
		})
		const starts = [...path.matchAll(/M([\d.-]+) ([\d.-]+)/g)]
		assert.equal(starts.length, 9)
		for (const [, x = ``, y = ``] of starts) {
			// A cross starts at the top of its upright stroke.
			const across = origin[0] + Number(x)
			const down = origin[1] + Number(y)
			assert.ok(Math.abs(across - Math.round(across)) < 1e-6, `x ${across}`)
			assert.ok(Math.abs(down - Math.round(down)) < 1e-6, `y ${down}`)
		}
	})
	void test(`nothing is drawn before there is room`, () => {
		assert.equal(crossPath({ ...box, width: 0, columns: 2, rows: 2 }), ``)
	})
})
