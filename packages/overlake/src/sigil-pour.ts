import type { DitherPattern } from "./dither.ts"
import { clamp, smooth } from "./random.ts"

/** Samples along a cell, for a small sigil, and the most along a whole one. */
const FINE = 8
const MOST = 144

/** How much harder the ink finds it to cross paper than to follow a stroke. */
const PAPER = 2.4
/** How many cells deep the edge of the flow is, as a share of the way out. */
const FRONT = 0.34
/** The corner of a sigil at rest, as a share of a cell: `ditherPath`'s own. */
const CORNER = 0.35

/**
 * How far along the strokes each cell is from the middle, from 0 to 1. Ink
 * runs down the strokes, and only creeps over the paper to one that stands
 * alone, so what is near on the paper may be late to fill.
 */
function reachOf({ cells, columns: n }: DitherPattern): number[][] {
	const far = Array.from({ length: n }, () =>
		Array.from({ length: n }, () => Number.POSITIVE_INFINITY),
	)
	const middle = (n - 1) / 2
	far[middle]![middle] = 0
	// Few cells and small costs: going round until nothing changes is enough.
	for (let changed = true; changed;) {
		changed = false
		for (let y = 0; y < n; y++) {
			for (let x = 0; x < n; x++) {
				const cost = cells[y]?.[x] ? 1 : PAPER
				for (let dy = -1; dy <= 1; dy++) {
					for (let dx = -1; dx <= 1; dx++) {
						const from = far[y + dy]?.[x + dx]
						if (from === undefined) continue
						const by = from + cost * Math.hypot(dx, dy)
						if (by < far[y]![x]! - 1e-9) {
							far[y]![x] = by
							changed = true
						}
					}
				}
			}
		}
	}
	const last = Math.max(
		...far.flatMap((row, y) => row.filter((_, x) => cells[y]?.[x])),
	)
	return far.map((row) => row.map((each) => Math.min(1.2, each / last)))
}

/**
 * How far inside the sigil at rest a place is, or outside it if under 0, in
 * cells. It is the shape that `ditherPath` draws, corners and all, so that the
 * ink comes to rest exactly where it is then left.
 */
function depthOf({ cells }: DitherPattern, x: number, y: number): number {
	const [column, row] = [Math.floor(x), Math.floor(y)]
	const on = (dx: number, dy: number) => cells[row + dy]?.[column + dx] ?? false
	const inside = on(0, 0)
	let depth = 0.5
	for (const dx of [-1, 1]) {
		for (const dy of [-1, 1]) {
			const toX = dx < 0 ? x - column : column + 1 - x
			const toY = dy < 0 ? y - row : row + 1 - y
			const [besideX, besideY] = [on(dx, 0), on(0, dy)]
			if (besideX !== inside) depth = Math.min(depth, toX)
			if (besideY !== inside) depth = Math.min(depth, toY)
			// A corner is rounded where both sides differ, and an inward one is
			// filled where the cell across it is on as well.
			const round =
				besideX !== inside &&
				besideY !== inside &&
				(inside || on(dx, dy)) &&
				toX < CORNER &&
				toY < CORNER
			if (round)
				depth = Math.min(depth, CORNER - Math.hypot(CORNER - toX, CORNER - toY))
		}
	}
	return inside ? depth : -depth
}

/**
 * How far the outline is from a quarter of a sigil's samples: the ink is where
 * it is over 0. The other three quarters are its mirrors.
 */
export type SigilField = number[][]

/** Where a sigil of `n` cells is sampled. */
function gridOf(n: number) {
	const fine = Math.max(3, Math.min(FINE, Math.floor(MOST / n)))
	/** One sample past each edge, so that every outline closes. */
	const side = n * fine + 2
	const half = Math.ceil(side / 2)
	/** Where a sample is, in cells. */
	const spot = (at: number) => (at - 0.5) / fine
	/** All of it is the same in both mirrors, so a quarter is worked out. */
	const quarter = (value: (x: number, y: number) => number): SigilField =>
		Array.from({ length: half }, (_, y) =>
			Array.from({ length: half }, (_unused, x) => value(x, y)),
		)
	/** Cells, each as full as it says, blurred until they run together. */
	const blur = (cells: number[][], loose: number): SigilField => {
		// The blur is the same along and down, so it is done one way at a time.
		const lens = Array.from({ length: half }, (_, at) =>
			Array.from(
				{ length: n },
				(_unused, cell) =>
					step(spot(at) - cell, loose) - step(spot(at) - cell - 1, loose),
			),
		)
		const across = cells.map((row) =>
			lens.map((through) =>
				row.reduce((sum, full, x) => sum + full * through[x]!, 0),
			),
		)
		return quarter((x, y) => {
			let ink = 0
			for (let at = 0; at < n; at++) ink += across[at]![x]! * lens[y]![at]!
			return ink
		})
	}
	return { fine, side, half, spot, quarter, blur }
}

/** A sigil at rest. */
export function restField(pattern: DitherPattern): SigilField {
	const { spot, quarter } = gridOf(pattern.columns)
	return quarter((x, y) => depthOf(pattern, spot(x), spot(y)))
}

/** Cells, each as full as it says, blurred until they run together. */
export const blurCells = (cells: number[][], loose: number): SigilField =>
	gridOf(cells.length).blur(cells, loose)

/** Which of its `n` cells to a side a field has ink in the middle of. */
export function readCells(field: SigilField, n: number): boolean[][] {
	const { fine } = gridOf(n)
	const read = (cell: number) =>
		Math.min(cell, n - 1 - cell) * fine + Math.ceil(fine / 2)
	return Array.from({ length: n }, (_, y) =>
		Array.from({ length: n }, (_unused, x) => field[read(y)]![read(x)]! > 0),
	)
}

/** The outline of a field of `n` cells, as an SVG path `size` units to a side. */
export function fieldPath(field: SigilField, n: number, size: number): string {
	const { side, spot } = gridOf(n)
	const whole = Array.from({ length: side }, (_, y) => {
		const row = field[Math.min(y, side - 1 - y)]!
		return Array.from(
			{ length: side },
			(_unused, x) => row[Math.min(x, side - 1 - x)]!,
		)
	})
	return outline(whole, (at) => (spot(at) * size) / n)
}

/** A soft step from 0 to 1 about 0, `wide` across. */
const step = (at: number, wide: number): number =>
	smooth(-wide / 2, wide / 2, at)

/**
 * Pours a sigil: gives a function from how much of it is there, 0 to 1, to
 * its outline as an SVG path, `size` units to a side.
 *
 * It is ink, and not a picture of the sigil uncovered. A drop lands in the
 * middle, runs out along the strokes, and swells where they meet; what is
 * between them is wet for a moment as it goes by. Then the surface draws in,
 * and what stands alone pinches off, until every cell is as it will stay. Run
 * the other way, it loosens first and then runs back into one drop.
 *
 * The outline is where a field over the square crosses a half. The field is
 * the cells, each as full as it is by now, blurred by as much as the ink is
 * still loose. The cells are the same in every mirror, so all of this is.
 */
export function pourSigil(
	pattern: DitherPattern,
	size: number,
): (poured: number) => string {
	const n = pattern.columns
	const middle = (n - 1) / 2
	const { quarter, blur } = gridOf(n)
	const reach = reachOf(pattern)
	const rest = restField(pattern)

	/** How full each cell is, with this much poured. */
	const fill = (poured: number): number[][] => {
		const front = poured * (1 + FRONT) * 1.12
		const drop = smooth(0, 0.14, poured) * (1 - smooth(0.24, 0.55, poured))
		const wide = middle * (0.12 + 0.62 * poured)
		return pattern.cells.map((row, y) =>
			row.map((on, x) => {
				const past = (front - reach[y]![x]!) / FRONT
				const wet = smooth(0, 1, past)
				const film = on ? 0 : 0.92 * wet * (1 - smooth(0.5, 1.5, past))
				const out = Math.hypot(x - middle, y - middle)
				const bead = drop * 1.15 * smooth(wide + 0.9, wide - 0.5, out)
				return Math.max(on ? wet : film, bead)
			}),
		)
	}

	return (share) => {
		const poured = clamp(share)
		if (poured === 0) return ``
		const settled = clamp((poured - 0.55) / 0.45) ** 2.2
		const loose = 0.7 + 1.5 * (1 - smooth(0.2, 0.85, poured))
		const ink = blur(fill(poured), loose)
		const field = quarter((x, y) => {
			const wet = ink[y]![x]! - 0.5
			return wet + (rest[y]![x]! - wet) * settled
		})
		return fieldPath(field, n, size)
	}
}

/** Where a square field crosses nothing, as closed lines. */
function outline(field: number[][], place: (at: number) => number): string {
	const side = field.length
	/** From the edge a line leaves by, to the edge it goes to and where. */
	const next = new Map<number, number>()
	const points = new Map<number, string>()
	const value = (x: number, y: number) => field[y]![x]!
	/** The crossing on the edge right of a sample, or under it. */
	const cross = (x: number, y: number, down: boolean): number => {
		const key = (y * side + x) * 2 + (down ? 1 : 0)
		if (!points.has(key)) {
			const here = value(x, y)
			const there = down ? value(x, y + 1) : value(x + 1, y)
			const share = here / (here - there)
			const px = place(x + (down ? 0 : share))
			const py = place(y + (down ? share : 0))
			points.set(key, `${px.toFixed(2)} ${py.toFixed(2)}`)
		}
		return key
	}
	for (let y = 0; y < side - 1; y++) {
		const [above, below] = [field[y]!, field[y + 1]!]
		for (let x = 0; x < side - 1; x++) {
			const a = above[x]! > 0
			const b = above[x + 1]! > 0
			const c = below[x + 1]! > 0
			const d = below[x]! > 0
			if (a === b && b === c && c === d) continue
			const top = () => cross(x, y, false)
			const right = () => cross(x + 1, y, true)
			const bottom = () => cross(x, y + 1, false)
			const left = () => cross(x, y, true)
			// Each line keeps the ink on its right.
			const lines: [number, number][] = []
			if (a && c && !b && !d) {
				lines.push([top(), right()], [bottom(), left()])
			} else if (b && d && !a && !c) {
				lines.push([right(), bottom()], [left(), top()])
			} else {
				const edges: [boolean, boolean, () => number][] = [
					[a, b, top],
					[b, c, right],
					[c, d, bottom],
					[d, a, left],
				]
				const leaves = edges.find(([from, to]) => from && !to)!
				const enters = edges.find(([from, to]) => !from && to)!
				lines.push([leaves[2](), enters[2]()])
			}
			for (const [from, to] of lines) next.set(from, to)
		}
	}
	const parts: string[] = []
	while (next.size > 0) {
		const start = next.keys().next().value!
		const line: string[] = []
		for (let at: number | undefined = start; at !== undefined;) {
			line.push(points.get(at)!)
			const to = next.get(at)
			next.delete(at)
			at = to === start ? undefined : to
		}
		parts.push(`M${line.join(`L`)}Z`)
	}
	return parts.join(``)
}
