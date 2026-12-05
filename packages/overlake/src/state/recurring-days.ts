import { atomFamily } from "atom.io"

/** A day of the week as ISO 8601 numbers it: 1 is Monday and 7 is Sunday. */
export type Weekday = 1 | 2 | 3 | 4 | 5 | 6 | 7

/**
 * A `RecurringDaysPicker`: the days it holds, or `null` before any have been
 * chosen; whether its page is open; and the days checked on its page.
 */
export type RecurringDaysState = {
	open: boolean
	value: Weekday[] | null
	draft: Weekday[]
}

/**
 * State for each `RecurringDaysPicker`. A picker with a `name` is keyed by
 * it, so other components can read its days; an unnamed picker keeps its own.
 */
export const recurringDaysAtoms = atomFamily<RecurringDaysState, string>({
	key: `overlakeRecurringDays`,
	default: { open: false, value: null, draft: [] },
})

export const WEEKDAYS: readonly Weekday[] = [1, 2, 3, 4, 5, 6, 7]

const SHORT = [``, `Mon`, `Tue`, `Wed`, `Thu`, `Fri`, `Sat`, `Sun`]

/** The days in the week's order, each once. */
export function inWeekOrder(days: readonly Weekday[]): Weekday[] {
	return WEEKDAYS.filter((day) => days.includes(day))
}

/**
 * The days as the phone's alarms say them: `only once` for none, `every day`,
 * `weekdays`, `weekends`, or the days' short names in the week's order.
 */
export function spokenDays(days: readonly Weekday[]): string {
	const set = inWeekOrder(days)
	const is = (want: Weekday[]): boolean =>
		set.length === want.length && want.every((day) => set.includes(day))
	if (set.length === 0) return `only once`
	if (set.length === 7) return `every day`
	if (is([1, 2, 3, 4, 5])) return `weekdays`
	if (is([6, 7])) return `weekends`
	return set.map((day) => SHORT[day]).join(`, `)
}
