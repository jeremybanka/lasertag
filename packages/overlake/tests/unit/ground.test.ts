import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { Box } from "../../src/contours.ts"
import {
	contourPath,
	landPaths,
	reliefToward,
	STEP,
	surveyLand,
} from "../../src/contours.ts"
import { firShape } from "../../src/firs.ts"

const LAND = { seed: 4, scale: 330, levels: 18 }

/** Every point a path visits. */
const points = (path: string): [number, number][] =>
	[...path.matchAll(/(-?[\d.]+) (-?[\d.]+)/g)].map((match) => [
		Number(match[1]),
		Number(match[2]),
	])

void describe(`contours`, () => {
	void test(`the same seed is the same land, and another is not`, () => {
		const draw = (seed: number) =>
			landPaths(surveyLand(600, 400, { ...LAND, seed }, []))[0]?.path
		assert.equal(draw(4), draw(4))
		assert.notEqual(draw(4), draw(5))
	})
	void test(`a round hill is one closed ring at the right radius`, () => {
		const size = 41
		const heights = new Float32Array(size * size)
		for (let j = 0; j < size; j++) {
			for (let i = 0; i < size; i++) {
				heights[j * size + i] = 20 - Math.hypot(i - 20, j - 20)
			}
		}
		const ring = contourPath(heights, size, size, 10)
		assert.equal(ring.match(/M/g)?.length, 1)
		assert.equal(ring.match(/Z/g)?.length, 1)
		for (const [x, y] of points(ring)) {
			const radius = Math.hypot(x / STEP - 20, y / STEP - 20)
			assert.ok(Math.abs(radius - 10) < 0.1, `radius ${radius}`)
		}
	})
	void test(`to be filled, every shape closes, even at the edge`, () => {
		const land = surveyLand(600, 400, { ...LAND, style: `bands` }, [])
		const sheets = landPaths(land)
		assert.ok(sheets.length > 4)
		for (const { path, fill } of sheets) {
			assert.ok(fill)
			assert.equal(path.match(/M/g)?.length, path.match(/Z/g)?.length)
		}
	})
	void test(`no line runs under the type`, () => {
		const box: Box = { left: 150, top: 120, right: 420, bottom: 240 }
		for (let seed = 1; seed <= 12; seed++) {
			const land = surveyLand(900, 600, { ...LAND, seed }, [box])
			for (const { path } of landPaths(land)) {
				for (const [x, y] of points(path)) {
					const under =
						x > box.left && x < box.right && y > box.top && y < box.bottom
					assert.ok(!under, `seed ${seed} at ${x}, ${y}`)
				}
			}
		}
	})
	void test(`land toward one side leaves the other empty`, () => {
		const relief = reliefToward(`right`, 0.5)
		const land = surveyLand(1200, 600, { ...LAND, relief }, [])
		const xs = landPaths(land).flatMap(({ path }) =>
			points(path).map(([x]) => x),
		)
		assert.ok(xs.length > 0)
		assert.ok(Math.min(...xs) >= 600)
	})
})

void describe(`firs`, () => {
	const stand = {
		seed: 11,
		cell: 9,
		left: 0,
		right: 800,
		base: 500,
		foot: 520,
		height: 300,
		spacing: 200,
	}
	void test(`the same seed is the same stand, and another is not`, () => {
		assert.deepEqual(firShape(stand), firShape(stand))
		assert.notEqual(firShape(stand).path, firShape({ ...stand, seed: 12 }).path)
	})
	void test(`has ground only where there is room for it`, () => {
		assert.ok(firShape(stand).ground)
		assert.equal(firShape({ ...stand, foot: 0 }).ground, null)
	})
})
