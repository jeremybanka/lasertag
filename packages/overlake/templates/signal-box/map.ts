import { selector } from "atom.io"

import { HOSTS, troubleOf } from "./data.ts"
import { signalFromAtom, signalList, SPAN } from "./state.ts"

/** How long one cell of the map is. */
const CELL = 10_000
/** How many rows of cells it has. */
export const ROWS = SPAN / CELL
/** How much of a cell's width its mark takes. */
const MARK = 0.84
const WORST = { none: 1, warning: 2, error: 3 }

/**
 * The map: all the log holds of what is in view, time running down it as it
 * does down the page, and a lane for each service. Three paths, in lanes
 * across and cells down.
 */
export const mapSelector = selector<{
	busy: string
	warnings: string
	errors: string
}>({
	key: `map`,
	get: ({ get }) => {
		const from = get(signalFromAtom)
		/** The worst in each cell: 1 for a request, 2 for a warning, 3 for an error. */
		const cells = new Uint8Array(ROWS * HOSTS.length)
		for (const signal of get(signalList.shown)) {
			const row = Math.floor((signal.at - from) / CELL)
			const lane = HOSTS.indexOf(signal.host)
			if (lane === -1) continue
			const at = row * HOSTS.length + lane
			const worst = WORST[troubleOf(signal) ?? `none`]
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
			warnings: paths[2] ?? ``,
			errors: paths[3] ?? ``,
		}
	},
})
