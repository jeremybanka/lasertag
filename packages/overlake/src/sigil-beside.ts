import type { DitherPattern } from "./dither.ts"
import { namedSigil, sigilPattern } from "./sigils.ts"

/*
 * A tile's count, measured in cells of the sigil under it, which are 8.75
 * reference pixels: it is 36 tall and 14 wider for each figure more, and
 * stands 6 out past the sigil's upper right corner (`StartTile.module.css`).
 */
const CELL = 8.75
const RADIUS = 18 / CELL
const OUT = 6 / CELL
const FIGURE = 14 / CELL
/** How near a cell may come to the count. */
const GAP = 0.3

/**
 * The sigil of a name with a count on its corner. The cells that the count
 * would touch are left out, each of them whole, and none of the rest moves.
 */
export function sigilBeside(name: string, count: number): DitherPattern {
	const pattern = sigilPattern(namedSigil(name))
	const middle = RADIUS - OUT
	const right = pattern.columns - middle
	const left = right - (String(count).length - 1) * FIGURE
	const isClear = (column: number, row: number): boolean => {
		const across = Math.max(left - (column + 1), column - right, 0)
		const down = Math.max(middle - (row + 1), row - middle, 0)
		return Math.hypot(across, down) >= RADIUS + GAP
	}
	return {
		...pattern,
		cells: pattern.cells.map((cells, row) =>
			cells.map((isOn, column) => isOn && isClear(column, row)),
		),
	}
}
