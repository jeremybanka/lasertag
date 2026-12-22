import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import type { ReadableToken } from "atom.io"
import { getState, subscribe } from "atom.io"

import * as canvas from "../../stories/desk/canvas-state.ts"
import * as dispatch from "../../stories/templates/dispatch/dispatch-state.ts"
import * as yard from "../../stories/templates/goods-yard/yard-state.ts"
import * as post from "../../stories/templates/post-room/post-state.ts"
import * as signal from "../../stories/templates/signal-box/signal-state.ts"

/** How often something is worked out while something else is done. */
function times(token: ReadableToken<any>, act: () => void): number {
	let count = 0
	const stop = subscribe(token, () => {
		count++
	})
	act()
	stop()
	return count
}

describe(`one thing done is one change to what is in view`, () => {
	beforeEach(() => {
		post.resetPost(true)
		dispatch.resetDispatch()
		yard.resetYard()
	})
	test(`in the post room`, () => {
		const { shown } = post.letterList
		assert.equal(times(shown, post.markDone), 1)
		assert.equal(times(shown, post.undo), 1)
		assert.equal(times(shown, post.toggleStar), 1)
		assert.equal(times(shown, post.resetPost), 1)
	})
	test(`in dispatch`, () => {
		const { shown } = dispatch.issueList
		dispatch.offer(`status`)
		const choose = () => {
			dispatch.choose(`doing`)
		}
		assert.equal(times(shown, choose), 1)
		assert.equal(times(shown, dispatch.resetDispatch), 1)
	})
	test(`in the signal box`, () => {
		assert.equal(times(signal.signalList.shown, signal.resetSignals), 1)
	})
	test(`and in the goods yard only to the books it is in`, () => {
		const { goods, orders, reviews } = yard.BOOKS
		const accept = () => {
			yard.setReviewState([`R012`], `accepted`)
		}
		assert.equal(times(reviews.shown, accept), 1)
		assert.equal(times(orders.shown, accept), 0)
		assert.equal(times(goods.shown, accept), 0)
		assert.equal(times(orders.shown, yard.resetYard), 1)
	})
})

test(`the post room's undo and redo are of what was done, not of what was opened`, () => {
	post.resetPost(true)
	const box = (): string =>
		getState(post.letterList.shown)
			.map(({ id }) => id)
			.join()
	const before = box()
	post.markDone()
	const after = box()
	assert.notEqual(after, before)
	post.undo()
	assert.equal(box(), before)
	post.redo()
	assert.equal(box(), after)
	assert.equal(getState(post.postHistoryAtom).past.length, 1)
	// Opening a letter is not something to undo.
	post.letterList.step(1)
	assert.equal(getState(post.postHistoryAtom).past.length, 1)
	for (let n = 0; n < 60; n++) post.toggleStar()
	assert.equal(getState(post.postHistoryAtom).past.length, 50)
})

test(`the canvas undoes what a person did, and nothing before it`, () => {
	const marks = (): number => getState(canvas.canvasMarksAtom).length
	canvas.resetCanvas()
	canvas.fitCanvas(600, 400)
	const fitted = getState(canvas.canvasMarksAtom)
	canvas.undoCanvas()
	assert.equal(getState(canvas.canvasMarksAtom), fitted)
	canvas.markCanvas(`flag`, 10, 10)
	canvas.toggleCanvasGrid()
	canvas.undoCanvas()
	assert.equal(getState(canvas.canvasGridAtom), true)
	assert.equal(marks(), fitted.length + 1)
	canvas.undoCanvas()
	assert.equal(marks(), fitted.length)
	canvas.redoCanvas()
	assert.equal(marks(), fitted.length + 1)
	for (let n = 0; n < 60; n++) canvas.markCanvas(`note`, n, 200)
	for (let n = 0; n < 60; n++) canvas.undoCanvas()
	assert.equal(marks(), fitted.length + 11)
})
