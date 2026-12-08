import { atomFamily } from "atom.io"

import type { ClockFace, ClockTime } from "./time-picker.ts"
import { toClock, twelve } from "./time-picker.ts"

/**
 * A `StatusBar`: whether its indicators are out, after a tap, and the time
 * its clock shows when it keeps its own.
 */
export type StatusBarState = { revealed: boolean; now: ClockTime | null }

/** State for each `StatusBar`, keyed by the bar's own id. */
export const statusBarAtoms = atomFamily<StatusBarState, string>({
	key: `overlakeStatusBar`,
	default: { revealed: false, now: null },
})

/** How long a tap leaves the indicators out, as the phone does. */
export const REVEAL_MS = 8000

/**
 * The time as the status bar shows it: `6:30` on a 12-hour clock, with no
 * AM or PM, and `18:30` on a 24-hour one.
 */
export function trayTime(time: ClockTime, face: ClockFace): string {
	if (face === 24) return toClock(time)
	return `${twelve(time.hour)}:${String(time.minute).padStart(2, `0`)}`
}
