import type { DitherPattern } from "./dither.ts"
import { clamp, smooth } from "./random.ts"
import type { SigilField } from "./sigil-pour.ts"
import { blurCells, readCells, restField } from "./sigil-pour.ts"

/** How much harder the ink finds it to cross paper than to follow a stroke. */
const PAPER = 1.6
/** How long a cell takes to fill, as a share of the way there. */
const FRONT = 0.55
/** How many cells about a change are loosened by it. */
const STIR = 3.2
/** How much a drop swells as it arrives, before it draws in. */
const SWELL = 0.4

const near = (a: number, b: number) => Math.abs(a - b) < 1e-6

/**
 * How far each cell is from the ink that stays, by way of `ink`, and whether
 * the shortest way to a cell that is `wanted` goes over it. Where there are
 * two such ways both count, or one mirror would differ from another.
 */
function waysTo(
	stays: boolean[][],
	ink: boolean[][],
	wanted: boolean[][],
): { far: number[][]; most: number; crossed: boolean[][] } {
	const n = ink.length
	const far = stays.map((row) =>
		row.map((on) => (on ? 0 : Number.POSITIVE_INFINITY)),
	)
	const middle = (n - 1) / 2
	// With nothing in common, it all runs back to the middle and out again.
	if (!stays.flat().includes(true)) far[middle]![middle] = 0
	const cost = (x: number, y: number, dx: number, dy: number) =>
		(ink[y]?.[x] ? 1 : PAPER) * Math.hypot(dx, dy)
	const beside = (
		x: number,
		y: number,
		each: (x: number, y: number, dx: number, dy: number) => void,
	) => {
		for (let dy = -1; dy <= 1; dy++)
			for (let dx = -1; dx <= 1; dx++)
				if ((dx || dy) && far[y + dy]?.[x + dx] !== undefined)
					each(x + dx, y + dy, dx, dy)
	}
	const everyCell = (each: (x: number, y: number) => void) => {
		for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) each(x, y)
	}
	// Few cells and small costs: going round until nothing changes is enough.
	for (let changed = true; changed;) {
		changed = false
		everyCell((x, y) => {
			beside(x, y, (fromX, fromY, dx, dy) => {
				const by = far[fromY]![fromX]! + cost(x, y, dx, dy)
				if (by < far[y]![x]! - 1e-9) {
					far[y]![x] = by
					changed = true
				}
			})
		})
	}
	const crossed = wanted.map((row) => [...row])
	for (let changed = true; changed;) {
		changed = false
		everyCell((x, y) => {
			if (!crossed[y]![x]) return
			beside(x, y, (fromX, fromY, dx, dy) => {
				const isWay = near(
					far[y]![x]!,
					far[fromY]![fromX]! + cost(x, y, dx, dy),
				)
				if (isWay && !crossed[fromY]![fromX]) {
					crossed[fromY]![fromX] = true
					changed = true
				}
			})
		})
	}
	const most = Math.max(
		1,
		...far.flatMap((row, y) => row.filter((_, x) => wanted[y]![x])),
	)
	return { far, most, crossed }
}

/**
 * Melts one sigil into another: gives a function from how far it has got,
 * 0 to 1, to the field that `fieldPath` draws.
 *
 * What both have stays where it is. What is new runs out from there, along its
 * strokes and over the paper, where it pinches off behind itself; what goes is
 * drawn back in the same way, from its far end. Only what is near a change
 * comes loose, so where one cell changes, the rest of the sigil holds still.
 *
 * `from` is any field, so one that is already melting can be turned towards
 * another at any moment, from exactly how it looks. The two have as many
 * cells as each other.
 */
export function meltSigil(
	from: SigilField,
	to: DitherPattern,
): (share: number) => SigilField {
	const n = to.columns
	const before = readCells(from, n)
	const after = to.cells
	const both = after.map((row, y) => row.map((on, x) => on && before[y]![x]!))
	const comes = after.map((row, y) => row.map((on, x) => on && !before[y]![x]!))
	const goes = before.map((row, y) => row.map((on, x) => on && !after[y]![x]!))
	const inward = waysTo(both, before, goes)
	const outward = waysTo(both, after, comes)
	const rest = restField(to)

	const stirred: [x: number, y: number][] = []
	for (let y = 0; y < n; y++) {
		for (let x = 0; x < n; x++) {
			const isWay = (ways: typeof inward) =>
				ways.crossed[y]![x]! && !both[y]![x]!
			if (isWay(inward) || isWay(outward)) stirred.push([x, y])
		}
	}
	const stir = blurCells(
		after.map((row, y) =>
			row.map((_, x) =>
				Math.max(
					0,
					...stirred.map(([atX, atY]) =>
						smooth(STIR, STIR - 2, Math.hypot(atX - x, atY - y)),
					),
				),
			),
		),
		2,
	)

	/** How wet a cell is, `front` of the way out to the furthest. */
	const wetness = (
		{ far, most, crossed }: typeof inward,
		wanted: boolean[][],
		front: number,
		x: number,
		y: number,
	): number => {
		if (!crossed[y]![x]) return 0
		const way = far[y]![x]! / most
		const past = (front * (1 + FRONT) - way * (1 - FRONT / 2)) / FRONT
		const wet = clamp(past)
		// Paper is only wet while the ink goes over it.
		return wanted[y]![x]
			? wet + SWELL * smooth(0.7, 1, past) * (1 - smooth(1, 1.7, past))
			: 0.95 * wet * (1 - smooth(0.8, 1.7, past))
	}

	return (share) => {
		const at = clamp(share)
		const leaving = 1 - at / 0.8
		const coming = (at - 0.05) / 0.85
		const full = after.map((row, y) =>
			row.map((_, x) =>
				both[y]![x]
					? 1
					: Math.max(
							wetness(inward, goes, leaving, x, y),
							wetness(outward, comes, coming, x, y),
						),
			),
		)
		const ink = blurCells(full, 1.7)
		const loose = smooth(0, 0.3, at) * (1 - smooth(0.6, 1, at))
		const turned = smooth(0.3, 0.8, at)
		return from.map((row, y) =>
			row.map((start, x) => {
				const still = start + (rest[y]![x]! - start) * turned
				const wet = ink[y]![x]! - 0.5
				return still + (wet - still) * clamp(stir[y]![x]!) * loose
			}),
		)
	}
}
