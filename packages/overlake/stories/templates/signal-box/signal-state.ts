import { atom, atomFamily, getState, selector, setState } from "atom.io"

import type { Signal } from "./signal-data.ts"
import { HOSTS, makeLog, makeSignal, METHODS, REGIONS } from "./signal-data.ts"

/** What the list can be narrowed by, and the first option of each is "any". */
export const FACETS = {
	since: [`any`, `5 min`, `15 min`],
	level: [`any`, `error`, `warn`, `info`],
	status: [`any`, `2xx`, `3xx`, `4xx`, `5xx`],
	method: [`any`, ...METHODS.map((method) => method.toLowerCase())],
	host: [`any`, ...HOSTS],
	region: [`any`, ...REGIONS],
	latency: [`any`, `over 200 ms`, `over 800 ms`, `over 2 s`],
} as const

export type FacetName = keyof typeof FACETS
export type Filters = Record<FacetName, string>

export const FACET_NAMES = Object.keys(FACETS) as FacetName[]

const ANY: Filters = {
	since: `any`,
	level: `any`,
	status: `any`,
	method: `any`,
	host: `any`,
	region: `any`,
	latency: `any`,
}

/** The saved views: each is a name for a set of filters. */
const VIEWS: Record<string, Partial<Filters>> = {
	all: {},
	errors: { level: `error` },
	slow: { latency: `over 800 ms` },
	billing: { host: `billing` },
}
export const VIEW_NAMES = Object.keys(VIEWS)

export const signalViewAtom = atom<string>({
	key: `signalView`,
	default: `all`,
})

/** Each view's filters as they are now, changed or not. */
const signalFiltersAtoms = atomFamily<Filters, string>({
	key: `signalFilters`,
	default: (view) => ({ ...ANY, ...VIEWS[view] }),
})

/** The filters of the view in view. */
export const viewFiltersSelector = selector<Filters>({
	key: `viewFilters`,
	get: ({ get }) => get(signalFiltersAtoms, get(signalViewAtom)),
})

/** The bar's line to type a query in, and the query it last kept. */
export type SignalQuery = { open: boolean; typing: string; kept: string }
export const signalQueryAtom = atom<SignalQuery>({
	key: `signalQuery`,
	default: { open: false, typing: ``, kept: `` },
})

/** Every request, newest first. */
export const signalLogAtom = atom<Signal[]>({
	key: `signalLog`,
	default: [],
})

/**
 * The cursor's request, by id, and what moved it there: the list brings a
 * request the keys moved to into view, and leaves the pointer's alone.
 */
export type SignalCursor = { id: string | undefined; by: `keys` | `pointer` }
export const signalCursorAtom = atom<SignalCursor>({
	key: `signalCursor`,
	default: { id: undefined, by: `keys` },
})

/** The request open beside the list, by id. */
export const signalOpenAtom = atom<string | undefined>({
	key: `signalOpen`,
	default: undefined,
})

export const signalLiveAtom = atom<boolean>({
	key: `signalLive`,
	default: true,
})

/**
 * The newest request the reader has had in view. Those after it arrived
 * while the list was scrolled away from its top, and are counted as new.
 */
export const signalSeenAtom = atom<number>({
	key: `signalSeen`,
	default: 0,
})

/** How many requests the log keeps; the oldest go first. */
const KEPT = 3000

const SINCE: Record<string, number> = { "5 min": 5, "15 min": 15 }
const OVER: Record<string, number> = {
	"over 200 ms": 200,
	"over 800 ms": 800,
	"over 2 s": 2000,
}

/**
 * A query typed in the bar. `status:5xx`, `host:api`, `level:error`,
 * `method:post`, `region:fra`, `latency:>800` and `since:15` narrow as the
 * filters do; any other word has to be in the path, the host or the agent.
 */
function readQuery(query: string): {
	filters: Partial<Filters>
	words: string[]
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
	return { filters, words, over }
}

function statusMatches(status: number, wanted: string): boolean {
	if (/^\dxx$/.test(wanted)) return String(status)[0] === wanted[0]
	return String(status) === wanted
}

/** Whether a request is one the filters and the query let through. */
function passes(
	signal: Signal,
	filters: Filters,
	query: string,
	now: number,
): boolean {
	const asked = readQuery(query)
	const all = { ...filters, ...asked.filters }
	const minutes = SINCE[all.since]
	if (minutes !== undefined && signal.at < now - minutes * 60_000) return false
	if (all.level !== `any` && signal.level !== all.level) return false
	if (all.status !== `any` && !statusMatches(signal.status, all.status)) {
		return false
	}
	if (all.method !== `any` && signal.method.toLowerCase() !== all.method) {
		return false
	}
	if (all.host !== `any` && signal.host !== all.host) return false
	if (all.region !== `any` && signal.region !== all.region) return false
	const over = asked.over ?? OVER[all.latency]
	if (over !== undefined && signal.latency <= over) return false
	const said = `${signal.host} ${signal.path} ${signal.agent}`.toLowerCase()
	return asked.words.every((word) => said.includes(word))
}

/** The requests in view: the view's filters and the kept query, newest first. */
export const shownSignalsSelector = selector<Signal[]>({
	key: `shownSignals`,
	get: ({ get }) => {
		const log = get(signalLogAtom)
		const filters = get(signalFiltersAtoms, get(signalViewAtom))
		const { kept, typing, open } = get(signalQueryAtom)
		// While a query is typed, the list follows it; Escape takes it back.
		const query = open ? typing : kept
		const now = log[0]?.at ?? 0
		return log.filter((signal) => passes(signal, filters, query, now))
	},
})

/** Start the log over: `count` requests ending now. */
export function resetSignals(count = 1500, end = Date.now()): void {
	const log = makeLog(count, end)
	setState(signalLogAtom, log)
	setState(signalSeenAtom, log[0]?.at ?? 0)
	setState(signalViewAtom, `all`)
	for (const view of VIEW_NAMES) {
		setState(signalFiltersAtoms, view, { ...ANY, ...VIEWS[view] })
	}
	setState(signalQueryAtom, { open: false, typing: ``, kept: `` })
	setState(signalCursorAtom, { id: log[0]?.id, by: `keys` })
	setState(signalOpenAtom, undefined)
	setState(signalLiveAtom, true)
}

let arrivals = 0
/** One request arrives, now. */
export function arrive(): void {
	const signal = makeSignal(arrivals++, Date.now(), 11)
	signal.id = `live-${arrivals}`
	setState(signalLogAtom, (log) => [signal, ...log].slice(0, KEPT))
}

/** Move the cursor `step` requests down the list, or up. */
export function stepCursor(step: number): void {
	const shown = getState(shownSignalsSelector)
	if (shown.length === 0) return
	const at = shown.findIndex(
		(signal) => signal.id === getState(signalCursorAtom).id,
	)
	const next = Math.max(
		0,
		Math.min(shown.length - 1, (at === -1 ? 0 : at) + step),
	)
	setState(signalCursorAtom, { id: shown[next]?.id, by: `keys` })
	// What is open follows the cursor, as a reading pane does.
	if (getState(signalOpenAtom) !== undefined) {
		setState(signalOpenAtom, shown[next]?.id)
	}
}

/** The cursor is on something in view: the first, if its own has gone. */
function keepCursor(): void {
	const shown = getState(shownSignalsSelector)
	const { id } = getState(signalCursorAtom)
	if (shown.some((each) => each.id === id)) return
	setState(signalCursorAtom, { id: shown[0]?.id, by: `keys` })
}

/** Turn to a saved view, which has filters of its own. */
export function showView(view: string): void {
	setState(signalViewAtom, view)
	keepCursor()
}

/** Take every filter off the view in view. */
export function clearFilters(): void {
	const view = getState(signalViewAtom)
	setState(signalFiltersAtoms, view, { ...ANY })
	keepCursor()
}

export function setFacet(name: FacetName, value: string): void {
	setState(signalFiltersAtoms, getState(signalViewAtom), (now) => ({
		...now,
		[name]: value,
	}))
	keepCursor()
}
