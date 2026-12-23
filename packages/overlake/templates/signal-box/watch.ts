import { atom, getState, selector, setState } from "atom.io"

import type { Signal } from "./data.ts"
import { HOSTS, kindOf } from "./data.ts"
import { goToSignal } from "./page.ts"
import { signalFromAtom, signalList, signalLogAtom, SPAN } from "./state.ts"

/*
 * What is watched rather than read: the board, the map and the errors. The log
 * does without any of it: see the README for how to leave a part out.
 */

/** How long one cell of the board and of the map is. */
const CELL = 10_000
/** How many cells the board has: ten minutes. */
export const CELLS = 60
/** How many cells ahead of now the board is wiped, to show where now is. */
const GAP = 3
/** How many rows of cells the map has. */
export const ROWS = SPAN / CELL
/** As many requests in ten seconds as fill a cell to the top. */
const FULL = 5
/** How much of a cell's width its mark takes. */
const MARK = 0.84
/** How much of a line's height the tallest mark takes. */
const TALL = 0.8

const cellOf = (at: number): number => Math.floor(at / CELL)

/** One thing gone wrong on the board, in the cell it happened in. */
type BoardMark = {
	key: string
	at: number
	x: number
	lane: number
	height: number
	server: boolean
}

/**
 * The board: the last ten minutes of each service, ten seconds to a cell.
 *
 * It is swept, as the trace beside a hospital bed is. A cell is always the
 * same ten seconds of its ten minutes; what is written in it stays where it is
 * until the sweep comes round and writes over it. So the picture is never
 * moved along, and where an eye left something it is still.
 */
export const boardSelector = selector<{
	/** The cell that is being written now. */
	head: number
	/** The cells as a path: as high as the service was busy. */
	busy: string
	marks: BoardMark[]
	/** When each of the ten minutes on it began, or nothing if it is wiped. */
	minutes: (number | undefined)[]
}>({
	key: `board`,
	get: ({ get }) => {
		const log = get(signalLogAtom)
		const now = cellOf(log.at(-1)?.at ?? 0)
		const first = now - CELLS + GAP + 1
		const cells = new Map<
			string,
			{ x: number; lane: number; count: number; faults: Signal[] }
		>()
		for (let n = log.length - 1; n >= 0; n--) {
			const signal = log[n]!
			const cell = cellOf(signal.at)
			if (cell < first) break
			const lane = HOSTS.indexOf(signal.host)
			const key = `${lane}:${cell}`
			const known = cells.get(key) ?? {
				x: cell % CELLS,
				lane,
				count: 0,
				faults: [],
			}
			known.count++
			if (signal.status >= 400) known.faults.push(signal)
			cells.set(key, known)
		}
		let busy = ``
		const marks: BoardMark[] = []
		for (const [key, { x, lane, count, faults }] of cells) {
			const height = Math.min(1, count / FULL) * TALL
			busy += `M${x} ${lane + 1}h${MARK}v${-height}h${-MARK}z`
			// The worst of them is the one that is marked, and the first of those.
			const server = faults.findLast((signal) => signal.status >= 500)
			const worst = server ?? faults.at(-1)
			if (worst === undefined) continue
			marks.push({
				key: `${key}:${server === undefined ? `client` : `server`}`,
				at: worst.at,
				x,
				lane,
				height: server === undefined ? TALL / FULL : TALL,
				server: server !== undefined,
			})
		}
		const perMinute = 60_000 / CELL
		const minutes = Array.from({ length: CELLS / perMinute }, (_, minute) => {
			const x = minute * perMinute
			const turn = now - (now % CELLS) + x
			const cell = turn > now ? turn - CELLS : turn
			return cell < first ? undefined : cell * CELL
		})
		return { head: now % CELLS, busy, marks, minutes }
	},
})

/** When the board's cell at a place across it was, 0 to 1. */
export function momentOnBoard(
	head: number,
	end: number,
	across: number,
): number {
	const x = Math.min(CELLS - 1, Math.floor(across * CELLS))
	const now = cellOf(end)
	return (now - head + x - (x > head ? CELLS : 0)) * CELL + CELL / 2
}

/**
 * The map: all the log holds of what is in view, time running down it as it
 * does down the page, and a lane for each service. Three paths, in lanes
 * across and cells down.
 */
export const mapSelector = selector<{
	busy: string
	client: string
	server: string
}>({
	key: `map`,
	get: ({ get }) => {
		const from = get(signalFromAtom)
		/** The worst in each cell: 1 for a request, 2 for a client's, 3. */
		const cells = new Uint8Array(ROWS * HOSTS.length)
		for (const signal of get(signalList.shown)) {
			const row = Math.floor((signal.at - from) / CELL)
			const at = row * HOSTS.length + HOSTS.indexOf(signal.host)
			const worst = signal.status >= 500 ? 3 : signal.status >= 400 ? 2 : 1
			if ((cells[at] ?? 0) < worst) cells[at] = worst
		}
		const paths = [``, ``, ``, ``]
		cells.forEach((worst, at) => {
			if (worst === 0) return
			const row = Math.floor(at / HOSTS.length)
			paths[worst] += `M${at % HOSTS.length} ${row}h${MARK}v1h${-MARK}z`
		})
		return {
			busy: paths[1] ?? ``,
			client: paths[2] ?? ``,
			server: paths[3] ?? ``,
		}
	},
})

/** All the errors of one kind: a service, and how it failed. */
export type ErrorKind = {
	kind: string
	host: string
	status: number
	/** In the order they came. */
	hits: Signal[]
	latest: Signal
	/** How many the reader has not looked at. */
	unread: number
}

/**
 * The errors among some requests, by kind, in the order each kind was first
 * seen. One that happens again adds to its own count, where it stands.
 */
function errorsOf(
	log: readonly Signal[],
	looked: Readonly<Record<string, number>>,
): ErrorKind[] {
	const kinds = new Map<string, ErrorKind>()
	for (const signal of log) {
		if (signal.status < 500) continue
		const kind = kindOf(signal)
		const known = kinds.get(kind) ?? {
			kind,
			host: signal.host,
			status: signal.status,
			hits: [],
			latest: signal,
			unread: 0,
		}
		known.hits.push(signal)
		known.latest = signal
		if (signal.at > (looked[kind] ?? 0)) known.unread++
		kinds.set(kind, known)
	}
	return [...kinds.values()]
}

/** For each kind of error, when the last one the reader looked at was. */
export const signalLookedAtom = atom<Readonly<Record<string, number>>>({
	key: `signalLooked`,
	default: {},
})

/** The errors in view. */
export const errorsSelector = selector<ErrorKind[]>({
	key: `errors`,
	get: ({ get }) => errorsOf(get(signalList.shown), get(signalLookedAtom)),
})

/** How many errors each service has had that nobody has looked at. */
export const unreadSelector = selector<number[]>({
	key: `unread`,
	get: ({ get }) => {
		const kinds = errorsOf(get(signalLogAtom), get(signalLookedAtom))
		return HOSTS.map((host) =>
			kinds
				.filter((each) => each.host === host)
				.reduce((sum, { unread }) => sum + unread, 0),
		)
	},
})

function looked(
	now: Readonly<Record<string, number>>,
	signal: Signal,
): Readonly<Record<string, number>> {
	const kind = kindOf(signal)
	return { ...now, [kind]: Math.max(now[kind] ?? 0, signal.at) }
}

// To open an error is to look at it.
signalList.onOpen(({ get, set }, id) => {
	const signal = get(signalLogAtom).find((each) => each.id === id)
	if (signal === undefined || signal.status < 500) return
	set(signalLookedAtom, (now) => looked(now, signal))
})

/** Look at an error: go to it, and it is no longer marked. */
export function lookAt(signal: Signal): void {
	setState(signalLookedAtom, (now) => looked(now, signal))
	goToSignal(signal)
}

/** Go to the next kind of error: one not looked at, if there is any. */
export function nextError(): void {
	const kinds = getState(errorsSelector)
	const { id } = getState(signalList.cursor)
	const at = kinds.findIndex(({ hits }) => hits.some((hit) => hit.id === id))
	const next =
		kinds.find(({ unread }, n) => unread > 0 && n !== at) ??
		kinds[(at + 1) % kinds.length]
	if (next !== undefined) lookAt(next.latest)
}
