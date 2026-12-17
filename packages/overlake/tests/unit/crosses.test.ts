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
	void test(`nothing is drawn before there is room`, () => {
		assert.equal(crossPath({ ...box, width: 0, columns: 2, rows: 2 }), ``)
	})
})
