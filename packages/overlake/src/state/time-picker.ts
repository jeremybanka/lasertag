import { atomFamily } from "atom.io"

import { wrap } from "../dates.ts"

/** A time of day, on a 24-hour clock. */
export type ClockTime = { hour: number; minute: number }

/** Whether a clock counts the hours to 12, twice, or to 24. */
export type ClockFace = 12 | 24

/**
 * A time being chosen. The hour and the minute are wheels, kept as a count of
 * how far each has been turned, which goes on past the end and around again.
 * `half` is the third wheel of a 12-hour clock: 0 before noon and 1 after.
 */
export type TimeDraft = { hourTurn: number; minuteTurn: number; half: 0 | 1 }

/**
 * A `TimePicker`: the time it holds as `18:30`, or `""` before one has been
 * chosen; whether its page is open; and the time on the page's wheels.
 */
export type TimePickerState = { open: boolean; value: string; draft: TimeDraft }

/**
 * State for each `TimePicker`. A picker with a `name` is keyed by it, so
 * other components can read its time; an unnamed picker keeps its own.
 */
export const timePickerAtoms = atomFamily<TimePickerState, string>({
	key: `overlakeTimePicker`,
	default: {
		open: false,
		value: ``,
		draft: { hourTurn: 0, minuteTurn: 0, half: 0 },
	},
})

export function timeDraftOf(time: ClockTime, face: ClockFace): TimeDraft {
	return {
		hourTurn: face === 24 ? time.hour : time.hour % 12,
		minuteTurn: time.minute,
		half: time.hour >= 12 ? 1 : 0,
	}
}

export function timeOf(draft: TimeDraft, face: ClockFace): ClockTime {
	const hour =
		face === 24
			? wrap(draft.hourTurn, 24)
			: wrap(draft.hourTurn, 12) + 12 * draft.half
	return { hour, minute: wrap(draft.minuteTurn, 60) }
}

function two(value: number): string {
	return String(value).padStart(2, `0`)
}

/** A time as `18:30`. */
export function toClock(time: ClockTime): string {
	return `${two(time.hour)}:${two(time.minute)}`
}

/** `18:30` as a time, or nothing if it is not one. */
export function fromClock(text: string): ClockTime | undefined {
	const match = /^(\d{1,2}):(\d{2})$/.exec(text)
	if (match === null) return undefined
	const hour = Number(match[1])
	const minute = Number(match[2])
	if (hour > 23 || minute > 59) return undefined
	return { hour, minute }
}

/** The hour as a 12-hour clock says it: 12, 1, 2 and on to 11. */
export function twelve(hour: number): number {
	return hour % 12 === 0 ? 12 : hour % 12
}

/** A time as it is said: `6:30 PM` on a 12-hour clock, `18:30` on a 24. */
export function spokenTime(time: ClockTime, face: ClockFace): string {
	if (face === 24) return toClock(time)
	return `${twelve(time.hour)}:${two(time.minute)} ${time.hour < 12 ? `AM` : `PM`}`
}

/** The clock the person's locale keeps. */
export function localClockFace(): ClockFace {
	const cycle = new Intl.DateTimeFormat(undefined, {
		hour: `numeric`,
	}).resolvedOptions().hourCycle
	return cycle === `h11` || cycle === `h12` ? 12 : 24
}
