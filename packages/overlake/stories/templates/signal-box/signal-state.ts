import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
import { recordList } from "../../../src/desk/record-list.ts"
import { savedViews } from "../kit/saved-views.ts"
import type { Signal } from "./signal-data.ts"
import { HOSTS, makeLog, makeSignal, METHODS, REGIONS } from "./signal-data.ts"

/** What the list can be narrowed by, and the first option of each is "any". */
const FACETS = {
	since: [`any`, `5 min`, `15 min`],
	level: [`any`, `error`, `warn`, `info`],
	status: [`any`, `2xx`, `3xx`, `4xx`, `5xx`],
	method: [`any`, ...METHODS.map((method) => method.toLowerCase())],
	host: [`any`, ...HOSTS],
	region: [`any`, ...REGIONS],
	latency: [`any`, `over 200ms`, `over 800ms`, `over 2s`],
} as const

export type FacetName = keyof typeof FACETS
type Filters = Record<FacetName, string>

/** The saved views: each is a name for a set of filters. */
export const signalViews = savedViews({
	key: `signal`,
	views: {
		all: {},
		errors: { level: `error` },
		slow: { latency: `over 800ms` },
		billing: { host: `billing` },
	},
	facets: FACETS,
	onChange: () => {
		keepPage()
	},
})

/** The bar's line to type a query in: see `readQuery`. */
export const signalQuery = findLine({
	key: `signal`,
	label: `query`,
	title: `query the log`,
	placeholder: `status:5xx host:api latency:>800`,
	group: `log`,
	words: [`find`, `filter`, `search`],
	onEnd: () => {
		keepPage()
	},
})

/** Every request, in the order they came. */
export const signalLogAtom = atom<Signal[]>({
	key: `signalLog`,
	default: [],
})

const MINUTE = 60_000
/** How much time the log holds. */
export const SPAN = 40 * MINUTE
/** Once it is full, it lets go of this much at once, the oldest. */
const LET_GO = 10 * MINUTE

/**
 * When the log begins: a round ten minutes. It holds `SPAN` from then, and the
 * map of it is drawn to that measure, so the map has room at its end that
 * fills in, and nothing on it moves as requests come. Every ten minutes the
 * oldest ten go, all at once.
 */
export const signalFromAtom = atom<number>({ key: `signalFrom`, default: 0 })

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

/** For each kind of error, when the last one the reader looked at was. */
export const signalLookedAtom = atom<Readonly<Record<string, number>>>({
	key: `signalLooked`,
	default: {},
})

/** An error's kind, by which it is counted: the service and the status. */
export function kindOf(signal: Signal): string {
	return `${signal.host} ${signal.status}`
}

const SINCE: Record<string, number> = { "5 min": 5, "15 min": 15 }
const OVER: Record<string, number> = {
	"over 200ms": 200,
	"over 800ms": 800,
	"over 2s": 2000,
}

/**
 * A query typed in the bar. `status:5xx`, `host:api`, `level:error`,
 * `method:post`, `region:fra`, `latency:>800` and `since:15` narrow as the
 * filters do; any other word has to be in the path, the host or the agent.
 */
function readQuery(query: string): {
	filters: Partial<Filters>
	words: string
	over: number | undefined
} {
	const filters: Partial<Filters> = {}
	const words: string[] = []
	let over: number | undefined
	for (const token of query.toLowerCase().split(/\s+/).filter(Boolean)) {
		const [name, value] = token.split(`:`)
		if (value === undefined || value === ``) {
			words.push(token)
		} else if (name === `latency`) {
			over = Number.parseInt(value.replace(/[^\d]/g, ``), 10) || undefined
		} else if (name === `since`) {
			filters.since = `${Number.parseInt(value, 10)} min`
		} else if (name !== undefined && name in FACETS) {
			filters[name as FacetName] = value
		} else {
			words.push(token)
		}
	}
	return { filters, words: words.join(` `), over }
}

function statusMatches(status: number, wanted: string): boolean {
	if (/^\dxx$/.test(wanted)) return String(status)[0] === wanted[0]
	return String(status) === wanted
}

/** A test of whether the filters and the query let a request through. */
function passing(
	filters: Filters,
	query: string,
	now: number,
): (signal: Signal) => boolean {
	const asked = readQuery(query)
	const all = { ...filters, ...asked.filters }
	const minutes = SINCE[all.since]
	const over = asked.over ?? OVER[all.latency]
	const found = finder(asked.words)
	return (signal) => {
		if (minutes !== undefined && signal.at < now - minutes * 60_000)
			return false
		if (all.level !== `any` && signal.level !== all.level) return false
		if (all.status !== `any` && !statusMatches(signal.status, all.status))
			return false
		if (all.method !== `any` && signal.method.toLowerCase() !== all.method)
			return false
		if (all.host !== `any` && signal.host !== all.host) return false
		if (all.region !== `any` && signal.region !== all.region) return false
		if (over !== undefined && signal.latency <= over) return false
		return found(`${signal.host} ${signal.path} ${signal.agent}`)
	}
}

/**
 * The requests in view: the view's filters and the kept query, in the order
 * they came.
 */
const shownSignalsSelector = selector<Signal[]>({
	key: `shownSignals`,
	get: ({ get }) => {
		const log = get(signalLogAtom)
		return log.filter(
			passing(
				get(signalViews.filters),
				get(signalQuery.text),
				log.at(-1)?.at ?? 0,
			),
		)
	},
})

export const signalList = recordList<Signal>({
	key: `signal`,
	shown: shownSignalsSelector,
	onOpen: ({ get, set }, id) => {
		const signal = get(signalLogAtom).find((each) => each.id === id)
		if (signal === undefined || signal.status < 500) return
		set(signalLookedAtom, (now) => looked(now, signal))
	},
})

/** The request that is open, while the log still has it. */
export const openSignalSelector = selector<Signal | undefined>({
	key: `openSignal`,
	get: ({ get }) => {
		const id = get(signalList.opened)
		return get(signalLogAtom).find((signal) => signal.id === id)
	},
})

function looked(
	now: Readonly<Record<string, number>>,
	signal: Signal,
): Readonly<Record<string, number>> {
	const kind = kindOf(signal)
	return { ...now, [kind]: Math.max(now[kind] ?? 0, signal.at) }
}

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
		JSON.stringify([get(signalViews.filters), get(signalQuery.text)]),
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
		const shown = get(shownSignalsSelector)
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
function goToSignal(signal: Signal): void {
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

/** Look at an error: go to it, and it is no longer marked. */
export function lookAt(signal: Signal): void {
	setState(signalLookedAtom, (now) => looked(now, signal))
	goToSignal(signal)
}

/** What came longer ago than this has been looked at, when the log is begun. */
const FOUND = 12 * MINUTE

const resetSignalsTransaction = transaction<(log: Signal[]) => void>({
	key: `resetSignals`,
	do: ({ reset, run, set }, log) => {
		const end = log.at(-1)?.at ?? 0
		const from = Math.floor((log[0]?.at ?? 0) / LET_GO) * LET_GO
		set(signalLogAtom, log)
		set(signalFromAtom, Math.max(from, roundedEnd(end) - SPAN))
		set(signalSeenAtom, end)
		set(signalFollowAtom, false)
		reset(signalPageAtom)
		run(signalViews.resetTransaction)()
		reset(signalQuery.state)
		const before: Record<string, number> = {}
		for (const signal of log) {
			if (signal.status >= 500 && signal.at < end - FOUND)
				before[kindOf(signal)] = signal.at
		}
		set(signalLookedAtom, before)
	},
})

/** The round ten minutes after a moment. */
function roundedEnd(at: number): number {
	return (Math.floor(at / LET_GO) + 1) * LET_GO
}

/** Start the log over: `count` requests, the last of them at `end`. */
export function resetSignals(count = 1500, end = Date.now()): void {
	const log = makeLog(count, end)
	const from = roundedEnd(end) - SPAN
	runTransaction(resetSignalsTransaction)(log.slice(firstFrom(log, from)))
	signalList.reset()
	pin()
	cursorToPage()
}

let arrivals = 0
/** One request arrives, now. */
export function arrive(): void {
	// Each has a moment of its own, for a page to begin at.
	const last = getState(signalLogAtom).at(-1)?.at ?? 0
	const signal = makeSignal(arrivals++, Math.max(Date.now(), last + 1), 11)
	signal.id = `live-${arrivals}`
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
