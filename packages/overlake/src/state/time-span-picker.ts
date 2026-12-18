import { atomFamily } from "atom.io"

import { wrap } from "../dates.ts"

/**
 * A length of time being chosen, kept as how far each wheel has been turned,
 * which goes on past the end and around again.
 */
export type TimeSpanDraft = {
	hourTurn: number
	minuteTurn: number
	secondTurn: number
}

/**
 * A `TimeSpanPicker`: the length it holds, in whole seconds, or `null` before
 * one has been chosen; whether its page is open; and the wheels on its page.
 */
export type TimeSpanPickerState = {
	open: boolean
	value: number | null
	draft: TimeSpanDraft
}

/**
 * State for each `TimeSpanPicker`. A picker with a `name` is keyed by it, so
 * other components can read its length; an unnamed picker keeps its own.
 */
export const timeSpanPickerAtoms = atomFamily<TimeSpanPickerState, string>({
	key: `overlakeTimeSpanPicker`,
	default: {
		open: false,
		value: null,
		draft: { hourTurn: 0, minuteTurn: 0, secondTurn: 0 },
	},
})

/** The longest span the wheels can show: 23 hours, 59 minutes, 59 seconds. */
export const LONGEST_SPAN = 24 * 3600 - 1

export function spanDraftOf(seconds: number): TimeSpanDraft {
	const whole = Math.min(Math.max(Math.round(seconds), 0), LONGEST_SPAN)
	return {
		hourTurn: Math.floor(whole / 3600),
		minuteTurn: Math.floor(whole / 60) % 60,
		secondTurn: whole % 60,
	}
}

export function spanOf(draft: TimeSpanDraft): number {
	return (
		wrap(draft.hourTurn, 24) * 3600 +
		wrap(draft.minuteTurn, 60) * 60 +
		wrap(draft.secondTurn, 60)
	)
}

function two(value: number): string {
	return String(value).padStart(2, `0`)
}

/**
 * A length of time as a clock writes it: `1:05:30`, or `5:30` with no hours.
 * Without seconds a clock's `1:30` could be either, so it is written out:
 * `1 h 30 min`, or `30 min` with no hours.
 */
export function spokenSpan(seconds: number, withSeconds = true): string {
	const draft = spanDraftOf(seconds)
	const hours = draft.hourTurn
	const minutes = draft.minuteTurn
	if (!withSeconds) {
		return hours > 0 ? `${hours} h ${two(minutes)} min` : `${minutes} min`
	}
	return hours > 0
		? `${hours}:${two(minutes)}:${two(draft.secondTurn)}`
		: `${minutes}:${two(draft.secondTurn)}`
}
