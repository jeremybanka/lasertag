import { atom, runTransaction, selector, setState, transaction } from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
import { recordList } from "../../../src/desk/record-list.ts"
import { savedViews } from "../kit/saved-views.ts"
import type { Level, Signal } from "./signal-data.ts"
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
		signalList.keep()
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
		signalList.keep()
	},
})

/** Every request, newest first. */
export const signalLogAtom = atom<Signal[]>({
	key: `signalLog`,
	default: [],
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

/** The requests in view: the view's filters and the kept query, newest first. */
const shownSignalsSelector = selector<Signal[]>({
	key: `shownSignals`,
	get: ({ get }) => {
		const log = get(signalLogAtom)
		return log.filter(
			passing(get(signalViews.filters), get(signalQuery.text), log[0]?.at ?? 0),
		)
	},
})

/** How far back the histogram looks, and how many columns that is cut into. */
export const HISTOGRAM_SPAN = 30 * 60_000
const BARS = 60

/**
 * How many of the requests in view there were in each half minute of the
 * last half hour, by how they went; when that ends; and the most in any one.
 */
export const histogramSelector = selector<{
	bars: Record<Level, number>[]
	end: number
	most: number
}>({
	key: `histogram`,
	get: ({ get }) => {
		const shown = get(shownSignalsSelector)
		const end = shown[0]?.at ?? 0
		const bars = Array.from({ length: BARS }, () => ({
			info: 0,
			warn: 0,
			error: 0,
		}))
		for (const signal of shown) {
			const back = end - signal.at
			if (back >= HISTOGRAM_SPAN) break
			const bar = bars[BARS - 1 - Math.floor((back / HISTOGRAM_SPAN) * BARS)]
			if (bar !== undefined) bar[signal.level]++
		}
		const most = Math.max(
			1,
			...bars.map((bar) => bar.info + bar.warn + bar.error),
		)
		return { bars, end, most }
	},
})

export const signalList = recordList<Signal>({
	key: `signal`,
	shown: shownSignalsSelector,
})

const resetSignalsTransaction = transaction<
	(log: Signal[], live: boolean) => void
>({
	key: `resetSignals`,
	do: ({ reset, run, set }, log, live) => {
		set(signalLogAtom, log)
		set(signalSeenAtom, log[0]?.at ?? 0)
		run(signalViews.resetTransaction)()
		reset(signalQuery.state)
		set(signalLiveAtom, live)
	},
})
/** Start the log over: `count` requests, the last of them at `end`. */
export function resetSignals(
	live = true,
	count = 1500,
	end = Date.now(),
): void {
	runTransaction(resetSignalsTransaction)(makeLog(count, end), live)
	signalList.reset()
}

let arrivals = 0
/** One request arrives, now. */
export function arrive(): void {
	const signal = makeSignal(arrivals++, Date.now(), 11)
	signal.id = `live-${arrivals}`
	setState(signalLogAtom, (log) => [signal, ...log].slice(0, KEPT))
}
