import { atom, selector } from "atom.io"
import {
	finder,
	findLine,
	passing,
	recordList,
	savedViews,
} from "overlake/desk"

import type { Signal } from "./data.ts"
import { HOSTS, levelOf, METHODS, REGIONS } from "./data.ts"

// The log. Your own goes in by `openLog` and `arrive`, in `page.ts`: see the
// README.

/** Every request, in the order they came. */
export const signalLogAtom = atom<Signal[]>({
	key: `signalLog`,
	default: [],
})

const MINUTE = 60_000
/** How much time the log holds. */
export const SPAN = 40 * MINUTE
/**
 * When the log begins: a round ten minutes. It holds `SPAN` from then, and the
 * map of it is drawn to that measure, so the map has room at its end that
 * fills in, and nothing on it moves as requests come. Every ten minutes the
 * oldest ten go, all at once.
 */
export const signalFromAtom = atom<number>({ key: `signalFrom`, default: 0 })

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

// What is in view

/** What the log can be narrowed by, and the first option of each is "any". */
const FACETS = {
	since: [`any`, `5 min`, `15 min`],
	level: [`any`, `error`, `warn`, `info`],
	status: [`any`, `2xx`, `3xx`, `4xx`, `5xx`],
	method: [`any`, ...METHODS.map((method) => method.toLowerCase())],
	host: [`any`, ...HOSTS],
	region: [`any`, ...REGIONS],
	latency: [`any`, `over 200ms`, `over 800ms`, `over 2s`],
}

type FacetName = keyof typeof FACETS
/** The saved views: each is a name for a set of filters. */
export const signalViews = savedViews({
	key: `signal`,
	views: {
		all: {},
		errors: { level: `error` },
		// The same as `isSlow`, which is what a row is marked by.
		slow: { latency: `over 2s` },
		billing: { host: `billing` },
	},
	facets: FACETS,
})

/** The bar's line to type a query in: see `readQuery`. */
export const signalFind = findLine({
	key: `signal`,
	label: `query`,
	title: `query the log`,
	placeholder: `status:5xx host:api latency:>800`,
	group: `log`,
	words: [`find`, `filter`, `search`],
})

/**
 * A query typed in the bar. `status:5xx`, `host:api`, `level:error`,
 * `method:post`, `region:fra`, `latency:>800` and `since:15` narrow as the
 * filters do; any other word has to be in the path, the host or the agent. What
 * is typed is all in small letters here, and a value has no spaces in it.
 */
function readQuery(query: string): {
	filters: Partial<Record<FacetName, string>>
	words: string
} {
	const filters: Partial<Record<FacetName, string>> = {}
	const words: string[] = []
	for (const token of query.toLowerCase().split(/\s+/).filter(Boolean)) {
		const [name = ``, value = ``] = token.split(`:`)
		if (value !== `` && Object.hasOwn(FACETS, name)) {
			filters[name as FacetName] = value
		} else {
			words.push(token)
		}
	}
	return { filters, words: words.join(` `) }
}

/** Whether two words are the same, however they are typed. */
function same(a: string, b: string): boolean {
	return a.toLowerCase() === b.toLowerCase()
}

/** The number in a filter: 15 of `15 min`, 800 of `>800`, 2000 of `over 2s`. */
function numberIn(said: string): number {
	const [, figures = `0`, unit] = /([\d.]+)\s*(s\b)?/.exec(said) ?? []
	return Number(figures) * (unit === undefined ? 1 : 1000)
}

/**
 * The requests in view: the view's filters and the kept query, in the order
 * they came.
 */
const shownSignalsSelector = selector<Signal[]>({
	key: `shownSignals`,
	get: ({ get }) => {
		const log = get(signalLogAtom)
		const now = log.at(-1)?.at ?? 0
		const query = readQuery(get(signalFind.text))
		const found = finder(query.words)
		const passes = passing<Signal>(
			{ ...get(signalViews.filters), ...query.filters },
			{
				since: ({ at }, since) => at >= now - numberIn(since) * MINUTE,
				level: (signal, wanted) => same(levelOf(signal), wanted),
				status: ({ status }, wanted) =>
					String(status).startsWith(wanted.replace(/xx$/, ``)),
				method: ({ method }, wanted) => same(method, wanted),
				host: ({ host }, wanted) => same(host, wanted),
				region: ({ region }, wanted) => same(region, wanted),
				latency: ({ latency }, over) => latency > numberIn(over),
			},
		)
		return log.filter(
			(signal) =>
				passes(signal) &&
				found(`${signal.host} ${signal.path} ${signal.agent}`),
		)
	},
})

/** The list of them. `page.ts` keeps the cursor on the page. */
export const signalList = recordList<Signal>({
	key: `signal`,
	one: `request`,
	place: `log`,
	records: signalLogAtom,
	shown: shownSignalsSelector,
})
