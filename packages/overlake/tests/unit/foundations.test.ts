import assert from "node:assert/strict"
import { describe, mock, test } from "node:test"

import type { KeyPress } from "../../src/foundations/keys.ts"
import {
	answer,
	direction,
	edge,
	isTyping,
	keyOf,
	sideways,
	lookup,
	turn,
} from "../../src/foundations/keys.ts"
import { pointerInput } from "../../src/foundations/modality.ts"
import {
	GLIDE,
	glideAt,
	glideProgress,
	glideTo,
} from "../../src/foundations/press.ts"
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
	void test(`to the sides is a step back or on, and a chord is neither`, () => {
		assert.equal(sideways(press(`a`), `desk`), -1)
		assert.equal(sideways(press(`L`, { shiftKey: true }), `desk`), 1)
		assert.equal(sideways(press(`ArrowRight`), `phone`), 1)
		assert.equal(sideways(press(`a`), `phone`), undefined)
		assert.equal(sideways(press(`w`), `desk`), undefined)
		assert.equal(sideways(press(`a`, { ctrlKey: true }), `desk`), undefined)
		assert.equal(sideways(press(`d`, { metaKey: true }), `desk`), undefined)
	})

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

void describe(`glide`, () => {
	const near = (actual: number, expected: number, within = 1e-6): void => {
		assert.ok(
			Math.abs(actual - expected) <= within,
			`${actual} is not ${expected}`,
		)
	}
	const ln = Math.log(GLIDE.friction)

	void test(`a glide's speed is v₀μᵗ until it parks at 80`, () => {
		const { reach, duration } = glideAt(1000)
		const seconds = Math.log(80 / 1000) / ln
		near(duration, seconds * 1000)
		// The distance as v₀(μᵗ − 1) / ln μ, before it simplifies.
		near(reach, (1000 * (GLIDE.friction ** seconds - 1)) / ln)
		near(glideAt(-1000).reach, -reach)
	})

	void test(`it never starts above 4000, nor at all below 80`, () => {
		assert.deepEqual(glideAt(9000), glideAt(4000))
		near(glideAt(4000).reach, 3920 / -ln)
		assert.deepEqual(glideAt(80), { reach: 0, duration: 0 })
		assert.deepEqual(glideAt(-30), { reach: 0, duration: 0 })
	})

	void test(`a glide snapped to a stop is the one some release would have made`, () => {
		const natural = glideAt(2500)
		near(glideTo(natural.reach).duration, natural.duration)
		// Further takes longer, and nearer less.
		assert.ok(glideTo(natural.reach + 60).duration > natural.duration)
		assert.ok(glideTo(natural.reach - 60).duration < natural.duration)
	})

	void test(`it leaves at the release's speed and parks at 80`, () => {
		const { reach, duration } = glideAt(1500)
		const at = (t: number): number => reach * glideProgress(duration, t)
		const dt = 1e-6
		near(at(0), 0)
		near(at(1), reach)
		// Speed is in pixels per second; t runs over `duration` milliseconds.
		near(((at(dt) - at(0)) / dt / duration) * 1000, 1500, 0.01)
		near(((at(1) - at(1 - dt)) / dt / duration) * 1000, 80, 0.01)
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

	void test(`a trackpad carries something as far as it goes, and a click is one step`, () => {
		mock.timers.enable({ apis: [`setTimeout`] })
		try {
			const reader = new WheelReader(DESK_WHEEL)
			let at = 0
			const carry = (delta: number, timeStamp: number): void => {
				reader.hear(wheel({ deltaY: delta, timeStamp }))
				reader.carry(delta, 24, (steps) => (at += steps))
			}
			for (let sent = 0; sent < 20; sent++) carry(4, sent * 16)
			// Eighty pixels, at 24 to a step; what is left over is not a click.
			mock.timers.tick(200)
			assert.equal(at, 3)
			for (let sent = 0; sent < 20; sent++) carry(-4, 1000 + sent * 16)
			assert.equal(at, 0)
			carry(100, 2000)
			assert.equal(at, 1)
			// Alone, a small event is the click of a wheel nothing else tells of.
			carry(8, 3000)
			mock.timers.tick(DESK_WHEEL.lone)
			assert.equal(at, 2)
		} finally {
			mock.timers.reset()
		}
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

	void test(`a slow frame in a swipe does not make it two`, () => {
		mock.timers.enable({ apis: [`setTimeout`] })
		try {
			const reader = new WheelReader(DESK_WHEEL)
			const steps: number[] = []
			for (let sent = 0; sent < 30; sent++) {
				// The page stalls after the first event, which looks lone by then.
				if (sent === 1) mock.timers.tick(200)
				reader.hear(wheel({ deltaY: 9, timeStamp: sent * 12 }))
				reader.step(9, (way) => steps.push(way))
			}
			assert.deepEqual(steps, [1])
		} finally {
			mock.timers.reset()
		}
	})

	void test(`small clicks with a pause between them are each a step`, () => {
		mock.timers.enable({ apis: [`setTimeout`] })
		try {
			const reader = new WheelReader(DESK_WHEEL)
			const steps: number[] = []
			for (const time of [0, 60, 120]) {
				reader.hear(wheel({ deltaY: 4, timeStamp: time }))
				reader.step(4, (way) => steps.push(way))
				mock.timers.tick(60)
			}
			assert.deepEqual(steps, [1, 1, 1])
		} finally {
			mock.timers.reset()
		}
	})
})
