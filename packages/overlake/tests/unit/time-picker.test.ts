import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	fromClock,
	spokenTime,
	timeDraftOf,
	timeOf,
	toClock,
	twelve,
} from "../../src/state/time-picker.ts"

void describe(`time picker`, () => {
	void test(`a time is written 18:30 and read back`, () => {
		assert.equal(toClock({ hour: 6, minute: 5 }), `06:05`)
		assert.deepEqual(fromClock(`18:30`), { hour: 18, minute: 30 })
		assert.deepEqual(fromClock(`6:30`), { hour: 6, minute: 30 })
		assert.equal(fromClock(`24:00`), undefined)
		assert.equal(fromClock(`12:60`), undefined)
		assert.equal(fromClock(``), undefined)
	})

	void test(`a 12-hour clock says 12 for noon and midnight`, () => {
		assert.deepEqual([0, 1, 11, 12, 13, 23].map(twelve), [12, 1, 11, 12, 1, 11])
		assert.equal(spokenTime({ hour: 0, minute: 0 }, 12), `12:00 AM`)
		assert.equal(spokenTime({ hour: 12, minute: 5 }, 12), `12:05 PM`)
		assert.equal(spokenTime({ hour: 18, minute: 30 }, 12), `6:30 PM`)
		assert.equal(spokenTime({ hour: 18, minute: 30 }, 24), `18:30`)
	})

	void test(`the wheels give back the time they were set to, on either clock`, () => {
		for (const face of [12, 24] as const) {
			for (const hour of [0, 1, 11, 12, 13, 23]) {
				const time = { hour, minute: 42 }
				assert.deepEqual(timeOf(timeDraftOf(time, face), face), time)
			}
		}
	})

	void test(`the hour wheel goes around without turning AM to PM`, () => {
		const draft = timeDraftOf({ hour: 11, minute: 0 }, 12)
		assert.deepEqual(timeOf({ ...draft, hourTurn: draft.hourTurn + 1 }, 12), {
			hour: 0,
			minute: 0,
		})
		const late = timeDraftOf({ hour: 23, minute: 59 }, 24)
		assert.deepEqual(
			timeOf(
				{
					hourTurn: late.hourTurn + 1,
					minuteTurn: late.minuteTurn + 1,
					half: 0,
				},
				24,
			),
			{ hour: 0, minute: 0 },
		)
		assert.deepEqual(timeOf({ hourTurn: -1, minuteTurn: -1, half: 1 }, 12), {
			hour: 23,
			minute: 59,
		})
	})
})
