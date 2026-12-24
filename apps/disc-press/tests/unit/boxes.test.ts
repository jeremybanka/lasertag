import assert from "node:assert/strict"
import { test } from "node:test"

import {
	alignBoxes,
	gridStep,
	levelsOf,
	moveBox,
	scaleBox,
	sizeBox,
} from "../../src/model/boxes.ts"
import { box } from "./sample.ts"

const room = { width: 1280, height: 720 }

test(`a box lands on the grid, and only when there is one`, () => {
	const from = box(103, 97, 200, 50)
	const free = moveBox(from, 10, 10, room, undefined).box
	assert.deepEqual([free.x, free.y], [113, 107])
	const snapped = moveBox(from, 10, 10, room, { grid: 20 }).box
	assert.deepEqual([snapped.x, snapped.y], [120, 100])
	assert.deepEqual([snapped.width, snapped.height], [200, 50])
})

test(`a box cannot leave the menu`, () => {
	const far = moveBox(box(0, 0, 200, 50), 5000, 5000, room, undefined).box
	assert.deepEqual([far.x, far.y], [1080, 670])
	const back = moveBox(box(50, 50, 200, 50), -500, -500, room, { grid: 20 }).box
	assert.deepEqual([back.x, back.y], [0, 0])
})

test(`with no grid it is pulled level with what is near, and says where`, () => {
	const levels = levelsOf(room, [box(400, 200, 100, 100)])
	const near = moveBox(box(100, 100, 50, 50), 297, 0, room, {
		levels,
		reach: 6,
	})
	assert.equal(near.box.x, 400)
	assert.ok(near.guides.some(({ at, axis }) => axis === `x` && at === 400))
	const far = moveBox(box(100, 100, 50, 50), 260, 0, room, { levels, reach: 6 })
	assert.equal(far.box.x, 360)
	// Its middle is pulled as its sides are.
	const middle = moveBox(box(100, 100, 50, 50), 280, 0, room, {
		levels,
		reach: 6,
	})
	assert.equal(middle.box.x, 375)
})

test(`a side moves by itself, to the grid`, () => {
	const { box: east } = sizeBox(box(100, 100, 200, 50), `e`, 33, 90, room, {
		grid: 20,
	})
	assert.deepEqual(east, box(100, 100, 240, 50))
	const { box: west } = sizeBox(
		box(100, 100, 200, 50),
		`w`,
		-30,
		0,
		room,
		undefined,
	)
	assert.deepEqual(west, box(70, 100, 230, 50))
})

test(`a corner keeps the shape, and the corner across from it stays`, () => {
	const from = box(100, 100, 200, 100)
	const { box: big, by } = scaleBox(from, `se`, 200, 100, room, undefined, {
		least: 0,
		most: Infinity,
	})
	assert.deepEqual([big, by], [box(100, 100, 400, 200), 2])
	const { box: north } = scaleBox(from, `nw`, -50, -25, room, undefined, {
		least: 0,
		most: Infinity,
	})
	assert.deepEqual([north.x + north.width, north.y + north.height], [300, 200])
})

test(`a corner stops where its type would be too small or too big`, () => {
	const from = box(100, 100, 200, 100)
	const limits = { least: 0.5, most: 1.5 }
	assert.equal(
		scaleBox(from, `se`, -500, -500, room, undefined, limits).by,
		0.5,
	)
	assert.equal(scaleBox(from, `se`, 900, 900, room, undefined, limits).by, 1.5)
})

test(`a key goes to the next line of the grid, from on it or between`, () => {
	assert.equal(gridStep(100, 1, 20), 120)
	assert.equal(gridStep(103, 1, 20), 120)
	assert.equal(gridStep(103, -1, 20), 100)
	assert.equal(gridStep(100, -1, 20), 80)
})

test(`things are aligned with each other, and one alone with the menu`, () => {
	const two = [box(100, 0, 50, 10), box(300, 50, 100, 10)]
	assert.deepEqual(
		alignBoxes(two, `right`, room).map(({ x }) => x),
		[350, 300],
	)
	assert.equal(alignBoxes([box(5, 5, 280, 20)], `center`, room)[0]?.x, 500)
	const three = [box(0, 0, 10, 10), box(15, 0, 10, 10), box(90, 0, 10, 10)]
	assert.deepEqual(
		alignBoxes(three, `spread across`, room).map(({ x }) => x),
		[0, 45, 90],
	)
})
