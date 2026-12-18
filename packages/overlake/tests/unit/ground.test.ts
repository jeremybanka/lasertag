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
	void test(`a hill raised on the type still runs no line under it`, () => {
		const box: Box = { left: 150, top: 120, right: 420, bottom: 240 }
		const land = surveyLand(900, 600, LAND, [box])
		for (const x of [160, 285, 410, 520]) {
			const hill = { x, y: 180, rise: 0.34, radius: 84 }
			for (const { path } of landPaths(land, hill)) {
				for (const [px, py] of points(path)) {
					const under =
						px > box.left && px < box.right && py > box.top && py < box.bottom
					assert.ok(!under, `hill at ${x}: ${px}, ${py}`)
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
