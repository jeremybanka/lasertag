import { MONTH_NAMES } from "../dates.ts"

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const DAY = 24 * HOUR

/** How many of something, in words: `1 issue`, `12 issues`. */
export function spokenCount(
	count: number,
	one: string,
	many = `${one}s`,
): string {
	return `${count} ${count === 1 ? one : many}`
}

function midnightOf(at: number): number {
	return new Date(at).setHours(0, 0, 0, 0)
}

/** How many midnights there are from one moment to another. */
function daysBetween(from: number, to: number): number {
	return Math.round((midnightOf(to) - midnightOf(from)) / DAY)
}

/**
 * The day a moment is on, as a list says it: `today`, `yesterday`,
 * `tomorrow`, or `18 dec`, with the year if it is most of one away.
 */
export function spokenDay(at: number, now = Date.now()): string {
	const days = daysBetween(now, at)
	if (days === 0) return `today`
	if (days === -1) return `yesterday`
	if (days === 1) return `tomorrow`
	const date = new Date(at)
	const month = MONTH_NAMES[date.getMonth()]?.slice(0, 3).toLowerCase() ?? ``
	const day = `${date.getDate()} ${month}`
	return Math.abs(days) < 300 ? day : `${day} ${date.getFullYear()}`
}

/**
 * How long ago a moment was, as a list says it: `4 min`, `3 h`, `1 day`,
 * `5 days`. In a sentence, "ago" goes after any of them.
 */
export function spokenAgo(at: number, now = Date.now()): string {
	const ago = Math.max(0, now - at)
	if (ago < HOUR) return `${Math.floor(ago / MINUTE)} min`
	if (ago < DAY) return `${Math.floor(ago / HOUR)} h`
	return spokenCount(Math.floor(ago / DAY), `day`)
}
