import { selector } from "atom.io"

import type { Signal } from "./data.ts"
import { HOSTS, troubleOf } from "./data.ts"
import { errorsOf, signalLookedAtom } from "./errors.ts"
import { signalLogAtom } from "./state.ts"

/** How long one cell of the board is. */
const CELL = 10_000
/** How many cells it has: ten minutes. */
export const CELLS = 60
/** How many cells ahead of now it is wiped, to show where now is. */
const GAP = 3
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
	error: boolean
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
			if (lane === -1) continue
			const key = `${lane}:${cell}`
			const known = cells.get(key) ?? {
				x: cell % CELLS,
				lane,
				count: 0,
				faults: [],
			}
			known.count++
			if (troubleOf(signal) !== undefined) known.faults.push(signal)
			cells.set(key, known)
		}
		let busy = ``
		const marks: BoardMark[] = []
		for (const [key, { x, lane, count, faults }] of cells) {
			const height = Math.min(1, count / FULL) * TALL
			busy += `M${x} ${lane + 1}h${MARK}v${-height}h${-MARK}z`
			// The worst of them is the one that is marked, and the first of those.
			const error = faults.findLast((signal) => troubleOf(signal) === `error`)
			const worst = error ?? faults.at(-1)
			if (worst === undefined) continue
			marks.push({
				key: `${key}:${error === undefined ? `warning` : `error`}`,
				at: worst.at,
				x,
				lane,
				height: error === undefined ? TALL / FULL : TALL,
				error: error !== undefined,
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
