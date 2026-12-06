import assert from "node:assert/strict"
import { describe, mock, test } from "node:test"

import type { KeyPress } from "../../src/foundations/keys.ts"
import {
	answer,
	direction,
	edge,
	isTyping,
	keyOf,
	lookup,
	turn,
} from "../../src/foundations/keys.ts"
import { pointerInput } from "../../src/foundations/modality.ts"
import {
	narrow,
	TYPEAHEAD_START,
	typeahead,
} from "../../src/foundations/typeahead.ts"
import type { WheelReading } from "../../src/foundations/wheel.ts"
import {
	DESK_WHEEL,
	WheelReader,
	wheelTravel,
} from "../../src/foundations/wheel.ts"

function press(key: string, held: Partial<KeyPress> = {}): KeyPress {
	return {
		key,
		altKey: false,
		ctrlKey: false,
		metaKey: false,
		shiftKey: false,
		isComposing: false,
		keyCode: 0,
		...held,
	}
}

/** Something with `matches`, standing in for an element. */
function element(selector: string): { matches: (wanted: string) => boolean } {
	return {
		matches: (wanted) =>
			wanted.split(`, `).some((each) => each.startsWith(selector)),
	}
}

void describe(`keys`, () => {
	void test(`a key is read in lower case, and not at all under Ctrl, Alt or Meta`, () => {
		assert.equal(keyOf(press(`Z`, { shiftKey: true })), `z`)
		assert.equal(keyOf(press(`ArrowUp`)), `ArrowUp`)
		assert.equal(keyOf(press(`z`, { ctrlKey: true })), undefined)
		assert.equal(keyOf(press(`z`, { metaKey: true })), undefined)
		assert.equal(keyOf(press(`z`, { altKey: true })), undefined)
	})

	void test(`a key that ends an input method's composition is not read`, () => {
		assert.equal(keyOf(press(`Escape`, { isComposing: true })), undefined)
		// Safari sends the Escape after composing with key code 229.
		assert.equal(keyOf(press(`Escape`, { keyCode: 229 })), undefined)
	})

	void test(`Shift looks for its own entry first, then the plain key`, () => {
		const table = { z: `undo`, "shift z": `redo`, "?": `hints` }
		assert.equal(lookup(press(`Z`, { shiftKey: true }), table), `redo`)
		assert.equal(lookup(press(`z`), table), `undo`)
		assert.equal(lookup(press(`?`, { shiftKey: true }), table), `hints`)
		assert.equal(lookup(press(`q`), table), undefined)
	})

	void test(`the phone moves on the arrows; the desk on WASD, HJKL and the arrows`, () => {
		assert.equal(direction(`ArrowDown`, `phone`), `down`)
		assert.equal(direction(`s`, `phone`), undefined)
		for (const [key, way] of [
			[`w`, `up`],
			[`a`, `left`],
			[`s`, `down`],
			[`d`, `right`],
			[`k`, `up`],
			[`h`, `left`],
			[`j`, `down`],
			[`l`, `right`],
			[`ArrowRight`, `right`],
		] as const) {
			assert.equal(direction(key, `desk`), way)
		}
	})

	void test(`q and e turn back and on at the desk; Page Up and Down everywhere`, () => {
		assert.equal(turn(`q`, `desk`), -1)
		assert.equal(turn(`e`, `desk`), 1)
		assert.equal(turn(`[`, `desk`), -1)
		assert.equal(turn(`]`, `desk`), 1)
		assert.equal(turn(`q`, `phone`), undefined)
		assert.equal(turn(`PageDown`, `phone`), 1)
		assert.equal(turn(`PageUp`, `desk`), -1)
	})

	void test(`Escape cancels and Enter confirms, unless Enter works what it is pressed on`, () => {
		assert.equal(answer(press(`Escape`), `phone`, null), `cancel`)
		assert.equal(answer(press(`Enter`), `phone`, element(`ol`)), `confirm`)
		assert.equal(answer(press(`Enter`), `phone`, element(`button`)), undefined)
		assert.equal(answer(press(`c`), `phone`, null), undefined)
	})

	void test(`at the desk c cancels and v confirms`, () => {
		assert.equal(answer(press(`c`), `desk`, null), `cancel`)
		assert.equal(
			answer(press(`V`, { shiftKey: true }), `desk`, null),
			undefined,
		)
		assert.equal(answer(press(`v`), `desk`, null), `confirm`)
		assert.equal(answer(press(`v`, { ctrlKey: true }), `desk`, null), undefined)
	})

	void test(`Home and End go to the ends`, () => {
		assert.equal(edge(`Home`), `first`)
		assert.equal(edge(`End`), `last`)
		assert.equal(edge(`PageUp`), undefined)
	})

	void test(`letters typed into a field are letters, not commands`, () => {
		assert.equal(isTyping({ tagName: `INPUT`, type: `text` }), true)
		assert.equal(isTyping({ tagName: `INPUT`, type: `search` }), true)
		assert.equal(isTyping({ tagName: `INPUT`, type: `checkbox` }), false)
		assert.equal(isTyping({ tagName: `TEXTAREA` }), true)
		assert.equal(isTyping({ tagName: `DIV`, isContentEditable: true }), true)
		assert.equal(isTyping({ tagName: `BUTTON` }), false)
		assert.equal(isTyping(null), false)
	})
})

void describe(`typeahead`, () => {
	const names = [`apple`, `apricot`, `banana`, `blueberry`, `cherry`]

	void test(`typing goes to the first name that begins with what was typed`, () => {
		const first = typeahead(TYPEAHEAD_START, `b`, 0, names, 0)
		assert.equal(first.index, 2)
		const second = typeahead(first.state, `l`, 100, names, 2)
		assert.equal(second.index, 3)
	})

	void test(`one letter over and over goes through the names it begins`, () => {
		let state = TYPEAHEAD_START
		let current = 0
		const seen: (number | undefined)[] = []
		for (let time = 0; time < 400; time += 100) {
			const found = typeahead(state, `a`, time, names, current)
			state = found.state
			if (found.index !== undefined) current = found.index
			seen.push(found.index)
		}
		assert.deepEqual(seen, [1, 0, 1, 0])
	})

	void test(`a pause of more than a second starts again`, () => {
		const first = typeahead(TYPEAHEAD_START, `b`, 0, names, 0)
		const later = typeahead(first.state, `c`, 1500, names, 2)
		assert.equal(later.state.query, `c`)
		assert.equal(later.index, 4)
	})

	void test(`a name that cannot be gone to is passed over`, () => {
		const found = typeahead(
			TYPEAHEAD_START,
			`b`,
			0,
			[`apple`, undefined, `blueberry`],
			0,
		)
		assert.equal(found.index, 2)
	})

	void test(`a space on its own is left to choose; after a letter it searches`, () => {
		assert.equal(
			typeahead(TYPEAHEAD_START, ` `, 0, [`a b`], -1).index,
			undefined,
		)
		const first = typeahead(
			TYPEAHEAD_START,
			`n`,
			0,
			[`new york`, `new zealand`, `newark`],
			-1,
		)
		assert.equal(first.index, 0)
		const second = typeahead(
			first.state,
			`e`,
			10,
			[`new york`, `new zealand`, `newark`],
			0,
		)
		const third = typeahead(
			second.state,
			`w`,
			20,
			[`new york`, `new zealand`, `newark`],
			0,
		)
		const fourth = typeahead(
			third.state,
			` `,
			30,
			[`new york`, `new zealand`, `newark`],
			0,
		)
		assert.equal(fourth.state.query, `new `)
		const fifth = typeahead(
			fourth.state,
			`z`,
			40,
			[`new york`, `new zealand`, `newark`],
			0,
		)
		assert.equal(fifth.index, 1)
	})

	void test(`the desk's picker narrows to names that contain what was typed`, () => {
		assert.deepEqual(
			narrow([`Harbour East`, `Harbour West`, `Kyoto`], `west`),
			[`Harbour West`],
		)
		assert.deepEqual(narrow([`Oslo`, `Lisbon`], `  `), [`Oslo`, `Lisbon`])
		assert.deepEqual(narrow([`Oslo`, `Lisbon`], `s`), [`Oslo`, `Lisbon`])
	})
})

void describe(`modality`, () => {
	void test(`the desk has one pointer; the phone tells a finger from a mouse`, () => {
		assert.equal(pointerInput(`touch`, `desk`), `pointer`)
		assert.equal(pointerInput(`touch`, `phone`), `touch`)
		assert.equal(pointerInput(`pen`, `phone`), `pen`)
		assert.equal(pointerInput(`mouse`, `phone`), `mouse`)
	})
})

function wheel(fields: Partial<WheelReading>): WheelReading {
	return { deltaMode: 0, deltaX: 0, deltaY: 0, timeStamp: 0, ...fields }
}

void describe(`wheel`, () => {
	void test(`lines are counted in pixels, and the larger of the two ways wins`, () => {
		assert.deepEqual(wheelTravel(wheel({ deltaMode: 1, deltaY: 3 })), {
			dx: 0,
			dy: 120,
			delta: 120,
			sideways: false,
		})
		assert.equal(wheelTravel(wheel({ deltaX: -30, deltaY: 4 })).sideways, true)
	})

	void test(`a wheel's click is one step, every click`, () => {
		const reader = new WheelReader(DESK_WHEEL)
		const steps: number[] = []
		for (const time of [0, 30, 60]) {
			const event = wheel({ deltaY: 100, wheelDeltaY: -120, timeStamp: time })
			reader.hear(event)
			reader.step(100, (way) => steps.push(way))
		}
		assert.deepEqual(steps, [1, 1, 1])
	})

	void test(`clicks sent together as one event are each a step`, () => {
		const reader = new WheelReader(DESK_WHEEL)
		const steps: number[] = []
		reader.hear(wheel({ deltaY: -300, wheelDeltaY: 360 }))
		reader.step(-300, (way) => steps.push(way))
		assert.deepEqual(steps, [-1, -1, -1])
		// Without the old measure there is no telling: one step, not three.
		reader.reset()
		steps.length = 0
		reader.hear(wheel({ deltaY: -300, timeStamp: 1000 }))
		reader.step(-300, (way) => steps.push(way))
		assert.deepEqual(steps, [-1])
	})

	void test(`a trackpad's swipe is one step however long it coasts`, () => {
		const reader = new WheelReader(DESK_WHEEL)
		const steps: number[] = []
		for (let time = 0; time < 400; time += 16) {
			const event = wheel({ deltaY: 12, timeStamp: time })
			assert.equal(reader.hear(event), false)
			reader.step(12, (way) => steps.push(way))
		}
		assert.deepEqual(steps, [1])
		reader.reset()
	})

	void test(`a small event that nothing follows was a click after all`, () => {
		mock.timers.enable({ apis: [`setTimeout`] })
		try {
			const reader = new WheelReader(DESK_WHEEL)
			const steps: number[] = []
			reader.hear(wheel({ deltaY: -8, timeStamp: 0 }))
			reader.step(-8, (way) => steps.push(way))
			assert.deepEqual(steps, [])
			mock.timers.tick(DESK_WHEEL.lone)
			assert.deepEqual(steps, [-1])
		} finally {
			mock.timers.reset()
		}
	})
})
