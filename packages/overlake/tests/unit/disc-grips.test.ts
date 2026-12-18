import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { reckon } from "../../stories/desk/reckon.ts"
import {
	levelsOf,
	moveBox,
	scaleBox,
	sizeBox,
} from "../../stories/disc/disc-grips.ts"

const box = { x: 100, y: 100, width: 200, height: 50 }
const alone = levelsOf([])

void describe(`taking hold of a box`, () => {
	void test(`it moves with the hand, and is pulled level with the middle`, () => {
		assert.deepEqual(moveBox(box, 30, 0, alone, 6), {
			box: { ...box, x: 130 },
			guides: [],
		})
		assert.deepEqual(moveBox(box, 157, 0, alone, 6), {
			box: { ...box, x: 260 },
			guides: [{ axis: `x`, at: 360 }],
		})
	})

	void test(`it is pulled level with its neighbors, unless let by`, () => {
		const levels = levelsOf([{ x: 54, y: 300, width: 20, height: 20 }])
		assert.equal(moveBox(box, -43, 0, levels, 6).box.x, 54)
		assert.equal(moveBox(box, -43, 0, levels, 0).box.x, 57)
	})

	void test(`it stays in the picture, and says nothing is level there`, () => {
		const { box: to, guides } = moveBox(box, 2000, -2000, alone, 6)
		assert.deepEqual(to, { ...box, x: 520, y: 0 })
		assert.deepEqual(guides, [])
	})

	void test(`an edge leaves the far one where it was`, () => {
		const west = sizeBox(box, `w`, 40, 0, alone, 0).box
		assert.deepEqual(west, { ...box, x: 140, width: 160 })
		// It cannot be pulled through itself.
		const flat = sizeBox(box, `n`, 0, 400, alone, 0).box
		assert.deepEqual(flat, { ...box, y: 134, height: 16 })
	})

	void test(`type keeps its shape, and stops at its sizes and the picture`, () => {
		const grown = scaleBox(box, `nw`, -100, 0, 0.5, 4)
		assert.deepEqual(grown, {
			by: 1.5,
			box: { x: 0, y: 75, width: 300, height: 75 },
		})
		assert.equal(scaleBox(box, `se`, 5000, 0, 0.5, 2).by, 2)
		assert.equal(scaleBox(box, `se`, 5000, 0, 0.5, 9).by, 3.1)
	})
})

void describe(`a number as it is typed`, () => {
	void test(`is a number, with or without its unit, or a short sum`, () => {
		assert.equal(reckon(` 54 `), 54)
		assert.equal(reckon(`6.7 s`), 6.7)
		assert.equal(reckon(`54+12`), 66)
		assert.equal(reckon(`720 / 3`), 240)
		assert.equal(reckon(`-4`), -4)
	})

	void test(`is nothing until it is finished`, () => {
		for (const text of [``, `54+`, `abc`, `1/0`, `1 2`]) {
			assert.equal(reckon(text), undefined, text)
		}
	})
})
