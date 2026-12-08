/** A day on the calendar. `month` counts from 1. */
export type CalendarDate = { year: number; month: number; day: number }

export const MONTH_NAMES = [
	`January`,
	`February`,
	`March`,
	`April`,
	`May`,
	`June`,
	`July`,
	`August`,
	`September`,
	`October`,
	`November`,
	`December`,
] as const

/** Monday first, as ISO 8601 has it. */
export const WEEKDAY_NAMES = [
	`Monday`,
	`Tuesday`,
	`Wednesday`,
	`Thursday`,
	`Friday`,
	`Saturday`,
	`Sunday`,
] as const

const DAY = 86_400_000

function stamp(date: CalendarDate): number {
	return Date.UTC(date.year, date.month - 1, date.day)
}

function dateAt(time: number): CalendarDate {
	const date = new Date(time)
	return {
		year: date.getUTCFullYear(),
		month: date.getUTCMonth() + 1,
		day: date.getUTCDate(),
	}
}

/** `value` wrapped into `0` to `count - 1`, for negative values too. */
export function wrap(value: number, count: number): number {
	return ((value % count) + count) % count
}

export function daysInMonth(year: number, month: number): number {
	return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

/** The same date with its day pulled back inside its month. */
export function clampDay(date: CalendarDate): CalendarDate {
	const day = Math.min(
		Math.max(date.day, 1),
		daysInMonth(date.year, date.month),
	)
	return day === date.day ? date : { ...date, day }
}

export function addDays(date: CalendarDate, days: number): CalendarDate {
	return dateAt(stamp(date) + days * DAY)
}

/** The same day in another month, or that month's last day if it is shorter. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
	const index = date.year * 12 + (date.month - 1) + months
	return clampDay({
		year: Math.floor(index / 12),
		month: wrap(index, 12) + 1,
		day: date.day,
	})
}

/** The day of the week, counting from Monday as 0. */
export function weekdayOf(date: CalendarDate): number {
	return wrap(new Date(stamp(date)).getUTCDay() - 1, 7)
}

/** The ISO 8601 week number: week 1 is the week with the year's first Thursday. */
export function isoWeek(date: CalendarDate): number {
	const thursday = addDays(date, 3 - weekdayOf(date))
	const first = { year: thursday.year, month: 1, day: 1 }
	return Math.floor((stamp(thursday) - stamp(first)) / (7 * DAY)) + 1
}

export function sameDay(a: CalendarDate, b: CalendarDate): boolean {
	return a.year === b.year && a.month === b.month && a.day === b.day
}

/** `2026-12-04`. */
export function toIso(date: CalendarDate): string {
	const pad = (value: number, length: number): string =>
		String(value).padStart(length, `0`)
	return `${pad(date.year, 4)}-${pad(date.month, 2)}-${pad(date.day, 2)}`
}

/** Read `2026-12-04`. Anything else, or a day that does not exist, is `undefined`. */
export function fromIso(text: string): CalendarDate | undefined {
	const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(text)
	if (match === null) return undefined
	const date = {
		year: Number(match[1]),
		month: Number(match[2]),
		day: Number(match[3]),
	}
	if (date.month < 1 || date.month > 12) return undefined
	return sameDay(date, clampDay(date)) ? date : undefined
}

/** Today, where the person is. */
export function todayDate(): CalendarDate {
	const now = new Date()
	return {
		year: now.getFullYear(),
		month: now.getMonth() + 1,
		day: now.getDate(),
	}
}

/**
 * The six weeks that hold a month, Monday first. Six always, so a calendar
 * that shows them never changes height from one month to the next.
 */
export function monthWeeks(year: number, month: number): CalendarDate[][] {
	const first = { year, month, day: 1 }
	const start = addDays(first, -weekdayOf(first))
	return Array.from({ length: 6 }, (_, week) =>
		Array.from({ length: 7 }, (__, day) => addDays(start, week * 7 + day)),
	)
}
