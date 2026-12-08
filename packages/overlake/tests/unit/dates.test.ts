import assert from "node:assert/strict"
import { describe, test } from "node:test"

import {
	addDays,
	addMonths,
	clampDay,
	daysInMonth,
	fromIso,
	isoWeek,
	monthWeeks,
	toIso,
	weekdayOf,
	wrap,
} from "../../src/dates.ts"
import {
	dateOf,
	draftOf,
	FIRST_YEAR,
	LAST_YEAR,
	turnDraft,
} from "../../src/state/date-picker.ts"

const day = (text: string) => {
	const date = fromIso(text)
	assert.ok(date, `${text} is a date`)
	return date
}

void describe(`dates`, () => {
	void test(`wrap goes around for negative values too`, () => {
		assert.equal(wrap(13, 12), 1)
		assert.equal(wrap(-1, 12), 11)
		assert.equal(wrap(-13, 12), 11)
	})

	void test(`daysInMonth knows the leap years`, () => {
		assert.equal(daysInMonth(2026, 2), 28)
		assert.equal(daysInMonth(2024, 2), 29)
		assert.equal(daysInMonth(1900, 2), 28)
		assert.equal(daysInMonth(2000, 2), 29)
		assert.equal(daysInMonth(2026, 12), 31)
	})

	void test(`fromIso reads a date and refuses a day that does not exist`, () => {
		assert.deepEqual(fromIso(`2026-12-04`), { year: 2026, month: 12, day: 4 })
		assert.equal(fromIso(``), undefined)
		assert.equal(fromIso(`2026-12-4`), undefined)
		assert.equal(fromIso(`2026-13-01`), undefined)
		assert.equal(fromIso(`2026-02-30`), undefined)
		assert.equal(fromIso(`2026-02-00`), undefined)
	})

	void test(`toIso writes what fromIso reads`, () => {
		assert.equal(toIso({ year: 2026, month: 3, day: 7 }), `2026-03-07`)
		assert.equal(toIso(day(`1984-02-29`)), `1984-02-29`)
	})

	void test(`addDays crosses months and years`, () => {
		assert.equal(toIso(addDays(day(`2026-12-31`), 1)), `2027-01-01`)
		assert.equal(toIso(addDays(day(`2026-03-01`), -1)), `2026-02-28`)
		assert.equal(toIso(addDays(day(`2026-12-04`), 7)), `2026-12-11`)
	})

	void test(`addMonths keeps the day, or takes the last one of a short month`, () => {
		assert.equal(toIso(addMonths(day(`2026-12-04`), 1)), `2027-01-04`)
		assert.equal(toIso(addMonths(day(`2026-01-31`), 1)), `2026-02-28`)
		assert.equal(toIso(addMonths(day(`2024-01-31`), 1)), `2024-02-29`)
		assert.equal(toIso(addMonths(day(`2026-01-12`), -12)), `2025-01-12`)
		assert.equal(toIso(addMonths(day(`2026-01-12`), -1)), `2025-12-12`)
	})

	void test(`clampDay pulls a day back inside its month`, () => {
		assert.deepEqual(clampDay({ year: 2026, month: 2, day: 31 }), {
			year: 2026,
			month: 2,
			day: 28,
		})
		assert.deepEqual(clampDay({ year: 2026, month: 2, day: 0 }), {
			year: 2026,
			month: 2,
			day: 1,
		})
	})

	void test(`weekdayOf counts from Monday`, () => {
		assert.equal(weekdayOf(day(`2026-12-04`)), 4)
		assert.equal(weekdayOf(day(`2026-11-30`)), 0)
		assert.equal(weekdayOf(day(`2026-12-06`)), 6)
	})

	void test(`isoWeek gives the first days of a year to the right year`, () => {
		assert.equal(isoWeek(day(`2026-12-04`)), 49)
		assert.equal(isoWeek(day(`2026-12-28`)), 53)
		// A Friday: still the last week of 2026.
		assert.equal(isoWeek(day(`2027-01-01`)), 53)
		assert.equal(isoWeek(day(`2027-01-04`)), 1)
		// A Monday in December that already belongs to the next year.
		assert.equal(isoWeek(day(`2024-12-30`)), 1)
	})

	void test(`monthWeeks is always six weeks, Monday first`, () => {
		const december = monthWeeks(2026, 12)
		assert.equal(december.length, 6)
		assert.ok(december.every((week) => week.length === 7))
		assert.equal(toIso(december[0]?.[0] ?? day(`2000-01-01`)), `2026-11-30`)
		assert.equal(toIso(december[5]?.[6] ?? day(`2000-01-01`)), `2027-01-10`)
		// A February that fits in four weeks still shows six.
		const february = monthWeeks(2027, 2)
		assert.equal(february.length, 6)
		assert.equal(toIso(february[0]?.[0] ?? day(`2000-01-01`)), `2027-02-01`)
	})
})

void describe(`the date picker's wheels`, () => {
	void test(`a draft reads back as the date it was made from`, () => {
		assert.deepEqual(dateOf(draftOf(day(`2026-12-04`))), day(`2026-12-04`))
	})

	void test(`the day wheel goes around its month`, () => {
		const december = draftOf(day(`2026-12-31`))
		assert.equal(toIso(dateOf(turnDraft(december, `day`, 1))), `2026-12-01`)
		assert.equal(toIso(dateOf(turnDraft(december, `day`, -31))), `2026-12-31`)
	})

	void test(`the month wheel goes around without changing the year`, () => {
		const december = draftOf(day(`2026-12-04`))
		assert.equal(toIso(dateOf(turnDraft(december, `month`, 1))), `2026-01-04`)
		assert.equal(toIso(dateOf(turnDraft(december, `month`, -12))), `2026-12-04`)
	})

	void test(`turning the month or the year pulls the day back when it must`, () => {
		const january = draftOf(day(`2026-01-31`))
		assert.equal(toIso(dateOf(turnDraft(january, `month`, 1))), `2026-02-28`)
		const leapDay = draftOf(day(`2024-02-29`))
		assert.equal(toIso(dateOf(turnDraft(leapDay, `year`, 1))), `2025-02-28`)
	})

	void test(`the year wheel stops at either end`, () => {
		const now = draftOf(day(`2026-12-04`))
		assert.equal(turnDraft(now, `year`, 500).year, LAST_YEAR)
		assert.equal(turnDraft(now, `year`, -500).year, FIRST_YEAR)
	})
})
