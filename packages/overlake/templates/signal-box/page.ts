import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import type { Signal } from "./data.ts"
import {
	signalFind,
	signalFromAtom,
	signalList,
	signalLogAtom,
	signalViews,
	SPAN,
} from "./state.ts"

// The log's way in

/** Once the log is full, it lets go of this much at once, the oldest. */
const LET_GO = 10 * 60_000

/** The round ten minutes after a moment. */
function roundedEnd(at: number): number {
	return (Math.floor(at / LET_GO) + 1) * LET_GO
}

const openLogTransaction = transaction<(log: Signal[], from: number) => void>({
	key: `openLog`,
	do: ({ reset, set }, log, from) => {
		set(signalLogAtom, log)
		set(signalFromAtom, from)
		set(signalSeenAtom, log.at(-1)?.at ?? 0)
		set(signalFollowAtom, false)
		reset(signalPageAtom)
	},
})

/** Open a log: the requests there are, in the order they came. */
export function openLog(log: readonly Signal[]): void {
	const from = roundedEnd(log.at(-1)?.at ?? Date.now()) - SPAN
	runTransaction(openLogTransaction)(log.slice(firstFrom(log, from)), from)
	signalList.reset()
	pin()
	cursorToPage()
}

/**
 * A request has come: it is the newest. Each has a moment of its own, for a
 * page to begin at, so one that came in the same millisecond as the last, or
 * late, is put just after it.
 */
export function arrive(come: Signal): void {
	const last = getState(signalLogAtom).at(-1)?.at ?? 0
	const signal = come.at > last ? come : { ...come, at: last + 1 }
	pin()
	const from = getState(signalFromAtom)
	if (signal.at >= from + SPAN) {
		// More than ten minutes, if nothing has come for as long as that.
		const later = roundedEnd(signal.at) - SPAN
		setState(signalFromAtom, later)
		setState(signalLogAtom, (log) => log.slice(firstFrom(log, later)))
	}
	setState(signalLogAtom, (log) => [...log, signal])
	const { after } = getState(pageSelector)
	if (after > 0 && getState(signalFollowAtom)) turnToNewest()
	else see()
}

// The page

/** Whether the page turns by itself when it is full. */
export const signalFollowAtom = atom<boolean>({
	key: `signalFollow`,
	default: false,
})

/**
 * The newest request the reader has had in view. Those after it are counted
 * as new.
 */
const signalSeenAtom = atom<number>({ key: `signalSeen`, default: 0 })

/** How many lines the page has room for: it is measured. */
const signalRoomAtom = atom<number>({ key: `signalRoom`, default: 24 })

type Page = {
	/** When its first request came. Until the reader has turned one, the last. */
	from: number | undefined
	/**
	 * What the log was narrowed to when the page was turned to with room left on
	 * it, to be filled. Narrowed to anything else, the page is a full one.
	 */
	filling: string | undefined
	/** The page before it, while that is on its way out. */
	leaving: { from: number; rows: readonly Signal[] } | undefined
	/** Which way it was turned, or 0 if it was simply put there. */
	way: -1 | 0 | 1
}
export const signalPageAtom = atom<Page>({
	key: `signalPage`,
	default: { from: undefined, filling: undefined, leaving: undefined, way: 0 },
})

/** What the log is narrowed to, as one string. */
const narrowedSelector = selector<string>({
	key: `narrowed`,
	get: ({ get }) =>
		JSON.stringify([
			get(signalViews.view),
			get(signalViews.filters),
			get(signalFind.text),
		]),
})

/** The first of `log` that came at `at` or after it. */
function firstFrom(log: readonly Signal[], at: number): number {
	let low = 0
	let high = log.length
	while (low < high) {
		const middle = (low + high) >> 1
		if ((log[middle]?.at ?? 0) < at) low = middle + 1
		else high = middle
	}
	return low
}

/**
 * The page in view: its lines, where they are in the log, and how many came
 * after it, and of those how many are new to the reader.
 *
 * A page begins where it was turned to and stays there. It is never moved by
 * what arrives: that goes on the page's empty lines, if it has any, and
 * otherwise waits to be turned to.
 */
export const pageSelector = selector<{
	index: number
	rows: Signal[]
	after: number
	fresh: number
	count: number
}>({
	key: `page`,
	get: ({ get }) => {
		const shown = get(signalList.shown)
		const room = get(signalRoomAtom)
		const { from, filling } = get(signalPageAtom)
		const full = Math.max(0, shown.length - room)
		const at = from === undefined ? full : firstFrom(shown, from)
		const index = filling === get(narrowedSelector) ? at : Math.min(at, full)
		const rows = shown.slice(index, index + room)
		const after = shown.length - index - rows.length
		const fresh = shown.length - firstFrom(shown, get(signalSeenAtom) + 1)
		return {
			index,
			rows,
			after,
			fresh: Math.min(after, fresh),
			count: shown.length,
		}
	},
})

/** What is on the page has been seen. */
function see(): void {
	const last = getState(pageSelector).rows.at(-1)?.at ?? 0
	setState(signalSeenAtom, (seen) => Math.max(seen, last))
}

/** Hold the page where it is, whatever arrives. */
function pin(): void {
	const { from } = getState(signalPageAtom)
	const first = getState(pageSelector).rows[0]?.at
	if (first === undefined || first === from) return
	setState(signalPageAtom, (page) => ({ ...page, from: first }))
}

/** What is in view is something else: the cursor is on the page. */
function keepPage(): void {
	pin()
	see()
	const { rows } = getState(pageSelector)
	const { id } = getState(signalList.cursor)
	if (!rows.some((row) => row.id === id))
		setState(signalList.cursor, { id: rows[0]?.id, by: `pointer` })
}

signalViews.onChange(keepPage)
signalFind.onChange(keepPage)

/**
 * The page has room for so many lines now. It begins where it did, unless it
 * was a full page and the last: then it still ends with the newest.
 */
export function setRoom(room: number): void {
	const before = getState(signalRoomAtom)
	if (room < 1 || room === before) return
	const { after, rows } = getState(pageSelector)
	if (after === 0 && rows.length === before)
		setState(signalPageAtom, (page) => ({
			...page,
			from: undefined,
			filling: undefined,
		}))
	setState(signalRoomAtom, room)
	keepPage()
}

/**
 * Turn to the page that begins at a place in the log. The old page is sent
 * out of view the way time runs, up for a later one and down for an earlier,
 * unless the page is being carried (`still`), as it is by the map's window.
 */
function turnTo(index: number, still = false): void {
	const page = getState(pageSelector)
	const shown = getState(signalList.shown)
	const to = Math.max(0, Math.min(shown.length - 1, index))
	const first = shown[to]
	const last = page.rows[0]
	if (first === undefined || last === undefined || to === page.index) return
	const room = getState(signalRoomAtom)
	setState(signalPageAtom, {
		from: first.at,
		filling: to + room > shown.length ? getState(narrowedSelector) : undefined,
		leaving: still ? undefined : { from: last.at, rows: page.rows },
		way: still ? 0 : to > page.index ? 1 : -1,
	})
	see()
}

/** The page that was on its way out has gone. */
export function pageGone(): void {
	const { from, filling } = getState(signalPageAtom)
	setState(signalPageAtom, { from, filling, leaving: undefined, way: 0 })
}

/** Put the cursor on the first line of the page, as turning it does. */
function cursorToPage(): void {
	const id = getState(pageSelector).rows[0]?.id
	setState(signalList.cursor, { id, by: `pointer` })
}

/** Turn the page: on, or back. Going back is not following. */
export function turnPage(way: -1 | 1): void {
	const { index, after } = getState(pageSelector)
	if (way === 1 ? after === 0 : index === 0) return
	if (way === -1) setState(signalFollowAtom, false)
	turnTo(index + way * getState(signalRoomAtom))
	cursorToPage()
}

/**
 * Turn to the newest: the next page, if all that is new will go on it, or else
 * as many of the last as fill one.
 */
export function turnToNewest(): void {
	const { index, after } = getState(pageSelector)
	const room = getState(signalRoomAtom)
	if (after === 0) return
	turnTo(after <= room ? index + room : index + after)
	cursorToPage()
}

/** Follow the log as it comes, a page at a time, or stop following it. */
export function follow(): void {
	const following = !getState(signalFollowAtom)
	setState(signalFollowAtom, following)
	if (following) turnToNewest()
}

/** Turn to where a moment is in the middle of the page. */
export function turnToMoment(at: number, still = false): void {
	const room = getState(signalRoomAtom)
	const { index, count } = getState(pageSelector)
	const to = firstFrom(getState(signalList.shown), at) - Math.floor(room / 2)
	const kept = Math.max(0, Math.min(count - room, to))
	if (kept === index) return
	setState(signalFollowAtom, false)
	turnTo(kept, still)
	cursorToPage()
}

/** Turn to a request, if it is not on the page, and put the cursor on it. */
export function goToSignal(signal: Signal): void {
	const { rows } = getState(pageSelector)
	if (!rows.some((row) => row.id === signal.id)) turnToMoment(signal.at)
	signalList.put(signal.id)
}

/** Bring the cursor's request on to the page: the next page, or the one before. */
export function reveal(id: string): void {
	const { index, rows } = getState(pageSelector)
	const at = getState(signalList.shown).findIndex((row) => row.id === id)
	if (at === -1) return
	if (at >= index + rows.length) turnTo(at)
	else if (at < index) {
		setState(signalFollowAtom, false)
		turnTo(at - getState(signalRoomAtom) + 1)
	}
}
