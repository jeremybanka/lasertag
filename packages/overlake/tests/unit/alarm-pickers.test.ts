import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { inWeekOrder, spokenDays } from "../../src/state/recurring-days.ts"
import { trayTime } from "../../src/state/status-bar.ts"
import {
	LONGEST_SPAN,
	spanDraftOf,
	spanOf,
	spokenSpan,
} from "../../src/state/time-span-picker.ts"

void describe(`time span picker`, () => {
	void test(`a span goes onto the wheels and back`, () => {
		assert.deepEqual(spanDraftOf(3930), {
			hourTurn: 1,
			minuteTurn: 5,
			secondTurn: 30,
		})
		for (const seconds of [0, 59, 60, 3599, 3600, 45296, LONGEST_SPAN]) {
			assert.equal(spanOf(spanDraftOf(seconds)), seconds)
		}
	})

	void test(`a span is kept between nothing and a day less a second`, () => {
		assert.equal(spanOf(spanDraftOf(-5)), 0)
		assert.equal(spanOf(spanDraftOf(LONGEST_SPAN + 100)), LONGEST_SPAN)
	})

	void test(`the wheels go around`, () => {
		// 25 hours is 1, -1 minutes is 59 and 61 seconds is 1.
		assert.equal(spanOf({ hourTurn: 25, minuteTurn: -1, secondTurn: 61 }), 7141)
	})

	void test(`a span is written as a clock writes it`, () => {
		assert.equal(spokenSpan(3930), `1:05:30`)
		assert.equal(spokenSpan(330), `5:30`)
		assert.equal(spokenSpan(0), `0:00`)
		assert.equal(spokenSpan(540, false), `9 min`)
		assert.equal(spokenSpan(3930, false), `1 h 05 min`)
	})
})

void describe(`recurring days picker`, () => {
	void test(`days come in the week's order, once each`, () => {
		assert.deepEqual(inWeekOrder([7, 1, 3, 1]), [1, 3, 7])
	})

	void test(`days are said the way the phone's alarms say them`, () => {
		assert.equal(spokenDays([]), `only once`)
		assert.equal(spokenDays([1, 2, 3, 4, 5, 6, 7]), `every day`)
		assert.equal(spokenDays([5, 4, 3, 2, 1]), `weekdays`)
		assert.equal(spokenDays([7, 6]), `weekends`)
		assert.equal(spokenDays([5, 1, 3]), `Mon, Wed, Fri`)
		assert.equal(spokenDays([1, 2, 3, 4, 5, 6]), `Mon, Tue, Wed, Thu, Fri, Sat`)
	})
})

void describe(`status bar`, () => {
	void test(`the clock leaves off AM and PM on a 12-hour clock`, () => {
		assert.equal(trayTime({ hour: 9, minute: 41 }, 12), `9:41`)
		assert.equal(trayTime({ hour: 0, minute: 5 }, 12), `12:05`)
		assert.equal(trayTime({ hour: 18, minute: 30 }, 12), `6:30`)
		assert.equal(trayTime({ hour: 9, minute: 41 }, 24), `09:41`)
	})
})
