const CLOCK = new Intl.DateTimeFormat(`en-GB`, {
	hour: `2-digit`,
	minute: `2-digit`,
	second: `2-digit`,
	fractionalSecondDigits: 3,
	hour12: false,
	timeZone: `UTC`,
})

/** A moment as the log writes it: to the millisecond, in UTC. */
export function clockOf(at: number): string {
	return CLOCK.format(at)
}

/** The same, to the second. */
export function secondOf(at: number): string {
	return clockOf(at).slice(0, 8)
}

/** The same, to the minute. */
export function minuteOf(at: number): string {
	return clockOf(at).slice(0, 5)
}

/** A time as long as it took, in the fewest figures that say it. */
export function spanOf(ms: number): string {
	if (ms < 1000) return `${ms} ms`
	return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`
}

/** How long something counts as just arrived, for drawing it coming in. */
export const FRESH = 1500

/**
 * Whether something came just now. Asked as it is first drawn, so that a line
 * that comes while it is watched arrives, and one that is turned to is there.
 */
export function isFresh(at: number): boolean {
	const ago = Date.now() - at
	return ago >= 0 && ago < FRESH
}
