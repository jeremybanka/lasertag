import { atomFamily } from "atom.io"

import type { CalendarDate } from "../dates.ts"
import { clampDay, daysInMonth, wrap } from "../dates.ts"

/**
 * A date being chosen. The month and the day are wheels, so each is kept as
 * a count of how far its wheel has been turned, which goes on past the end
 * and around again; the date is read off the wheels.
 */
export type DateDraft = { year: number; monthTurn: number; dayTurn: number }

/**
 * A `DatePicker`: the date it holds as `2026-12-04`, or `""` before one has
 * been chosen; whether its page is open; and the date on the page's wheels.
 */
export type DatePickerState = { open: boolean; value: string; draft: DateDraft }

/**
 * State for each `DatePicker`. A picker with a `name` is keyed by it, so
 * other components can read its date; an unnamed picker keeps its own.
 */
export const datePickerAtoms = atomFamily<DatePickerState, string>({
	key: `overlakeDatePicker`,
	default: {
		open: false,
		value: ``,
		draft: { year: 2000, monthTurn: 0, dayTurn: 0 },
	},
})

export const FIRST_YEAR = 1900
export const LAST_YEAR = 2100

export function draftOf(date: CalendarDate): DateDraft {
	return { year: date.year, monthTurn: date.month - 1, dayTurn: date.day - 1 }
}

export function dateOf(draft: DateDraft): CalendarDate {
	const month = wrap(draft.monthTurn, 12) + 1
	const day = wrap(draft.dayTurn, daysInMonth(draft.year, month)) + 1
	return { year: draft.year, month, day }
}

/**
 * Turn one wheel by `steps`. Turning the month or the year keeps the day,
 * unless the new month is too short for it; the year stops at either end.
 */
export function turnDraft(
	draft: DateDraft,
	wheel: `day` | `month` | `year`,
	steps: number,
): DateDraft {
	if (wheel === `day`) return { ...draft, dayTurn: draft.dayTurn + steps }
	const before = dateOf(draft)
	const year =
		wheel === `year`
			? Math.min(Math.max(draft.year + steps, FIRST_YEAR), LAST_YEAR)
			: draft.year
	const monthTurn =
		wheel === `month` ? draft.monthTurn + steps : draft.monthTurn
	const after = clampDay({
		year,
		month: wrap(monthTurn, 12) + 1,
		day: before.day,
	})
	return { year, monthTurn, dayTurn: after.day - 1 }
}
