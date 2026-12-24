import { atomFamily } from "atom.io"

import type { DitherPattern } from "../src/dither.ts"
import { namedSigil, offBalance, sigilPattern } from "../src/sigils.ts"

/** A logo as it is now, and the cells it changed last, the newest first. */
export type Logo = { pattern: DitherPattern; changed: readonly string[] }

/** How many other cells have a turn before the same one can change again. */
const REST = 8

/** Every logo starts as the sigil of its name. */
export const logoAtoms = atomFamily<Logo, string>({
	key: `logo`,
	default: () => ({
		pattern: sigilPattern(namedSigil(`overlake`)),
		changed: [],
	}),
})

/** Which of the deciding cells one is, or is a mirror of. */
export function deciderOf(x: number, y: number, columns: number): string {
	const middle = (columns - 1) / 2
	const [across, down] = [Math.abs(x - middle), Math.abs(y - middle)]
	return `${Math.max(across, down)},${Math.min(across, down)}`
}

/**
 * The logo with one more of its deciding cells turned over, and the mirrors of
 * it. It is never a sigil that would not have been drawn for a name.
 */
export function wander(logo: Logo, random: () => number = Math.random): Logo {
	const { pattern, changed } = logo
	const { columns, cells } = pattern
	const deciders = new Set(
		cells.flatMap((row, y) => row.map((_, x) => deciderOf(x, y, columns))),
	)
	const turned = [...deciders]
		.filter((decider) => !changed.includes(decider))
		.map((decider) => {
			const next: DitherPattern = {
				...pattern,
				cells: cells.map((row, y) =>
					row.map((on, x) => on !== (deciderOf(x, y, columns) === decider)),
				),
			}
			return { decider, next, off: offBalance(next), draw: random() }
		})
		.sort((a, b) => a.off - b.off || a.draw - b.draw)
	const { next, decider } = turned[0]!
	return { pattern: next, changed: [decider, ...changed].slice(0, REST) }
}
