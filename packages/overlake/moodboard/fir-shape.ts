import type { DitherPattern } from "../src/dither.ts"
import { ditherPath } from "../src/dither.ts"
import { clamp, hash } from "../src/random.ts"

/**
 * Douglas firs, drawn by diffusion. How solid the tree is at each point is
 * worked out first; overlake's own ordered dither then decides which cells
 * are on, and its own rounded, melted cells draw them. The one change is that
 * the whole lattice is turned 45 degrees, so wherever the tree thins out it
 * breaks along the diagonals, as boughs do.
 */
export type FirOptions = {
	seed: number
	/** One cell, in pixels. */
	cell: number
	/** The trees stand between these, in pixels. */
	left: number
	right: number
	/** The ground line. Everything from here down to `foot` is solid. */
	base: number
	foot: number
	/** The tallest tree, in pixels. */
	height: number
	/** Pixels between trunks, about. */
	spacing: number
	/** Half the width of a tree for each pixel of its height. */
	spread?: number | undefined
	/** 0: a solid tree that frays at its edge. 1: separate boughs. */
	boughs?: number | undefined
	/** How much the heights differ, 0 to 1. */
	ragged?: number | undefined
	/** Pixels the top leans for each pixel of height. */
	lean?: number | undefined
	radius?: number | undefined
	/** Let the base line rise and fall by this many pixels. */
	roll?: number | undefined
	/** How thick the trees are, 1 as usual. */
	gain?: number | undefined
}

const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5],
]

type Tree = { x: number; base: number; height: number }

function plant(options: FirOptions): Tree[] {
	const { seed, left, right, base, height, spacing } = options
	const ragged = options.ragged ?? 0.5
	const trees: Tree[] = []
	const count = Math.max(1, Math.round((right - left) / spacing))
	for (let i = 0; i <= count; i++) {
		const x =
			count === 1 && i === 1
				? Number.NaN
				: left +
					(count === 1 ? (right - left) / 2 : i * spacing) +
					(hash(i, 1, seed) - 0.5) * spacing * (count === 1 ? 0 : 0.8)
		if (Number.isNaN(x)) continue
		// Stands rise and fall together, and each tree differs a little more.
		const stand = 0.5 + 0.5 * Math.sin(i * 0.55 + seed * 1.7)
		const own = hash(i, 2, seed)
		trees.push({
			x,
			base: base + rollAt(options, x),
			height: height * (1 - ragged * (0.55 * stand + 0.45 * own)),
		})
	}
	return trees
}

function rollAt(options: FirOptions, x: number): number {
	const roll = options.roll ?? 0
	return roll * Math.sin(x / 260 + options.seed)
}

function solidity(
	tree: Tree,
	options: FirOptions,
	x: number,
	y: number,
): number {
	const { cell } = options
	const down = y - (tree.base - tree.height)
	if (down < 0 || y > tree.base + cell) return 0
	const lean = (options.lean ?? 0) * (tree.height - down)
	const out = Math.abs(x - tree.x - lean)
	const tier = Math.max(cell * 2.83, tree.height / 8)
	const within = (down / tier) % 1
	const spread = options.spread ?? 0.24
	const reach = down * spread * (0.6 + 0.5 * within) + cell * 0.3
	if (out > reach) return 0
	const body = clamp((1 - out / reach) * 1.7 * (options.gain ?? 1) + 0.12)
	// A bough leaves the trunk and falls away at 45 degrees.
	const bough = ((((down - out) / tier) % 1) + 1) % 1
	const boughs = options.boughs ?? 0.4
	const trunk = out < cell * 0.6 ? 1 : 0
	return Math.max(
		trunk * 0.9,
		body * (1 - boughs + boughs * (1.35 - 1.5 * bough)),
	)
}

export type FirShape = {
	/** The trees, as an SVG path in cells. */
	path: string
	/** Turns and places that path on the screen, as an SVG transform. */
	transform: [scale: number, x: number, y: number]
	/** The solid ground under them, in pixels, if there is any. */
	ground: { x: number; y: number; width: number; height: number } | null
}

/** The stand as shapes, to fill in any one color. */
export function firShape(options: FirOptions): FirShape {
	const { cell, left, right, foot } = options
	const trees = plant(options)
	const tall = Math.max(...trees.map((tree) => tree.height), 0)
	const top = options.base - tall - Math.abs(options.roll ?? 0) - cell
	const low = options.base + Math.abs(options.roll ?? 0)
	const unit = cell * Math.SQRT2
	// The turned lattice: screen x = (a - b) / √2, screen y = (a + b) / √2.
	const a0 = Math.floor((left + top) / unit) - 1
	const a1 = Math.ceil((right + low) / unit) + 1
	const b0 = Math.floor((top - right) / unit) - 1
	const b1 = Math.ceil((low - left) / unit) + 1
	const cells: boolean[][] = []
	for (let b = b0; b <= b1; b++) {
		const row: boolean[] = []
		for (let a = a0; a <= a1; a++) {
			const x = ((a + 0.5 - (b + 0.5)) * cell) / Math.SQRT2
			const y = ((a + 0.5 + b + 0.5) * cell) / Math.SQRT2
			if (x < left - unit || x > right + unit || y < top || y > low + unit) {
				row.push(false)
				continue
			}
			if (y > options.base + rollAt(options, x)) {
				row.push(x >= left - unit && x <= right + unit)
				continue
			}
			let level = 0
			for (const tree of trees) {
				if (Math.abs(tree.x - x) > tall * 0.8) continue
				level = Math.max(level, solidity(tree, options, x, y))
			}
			const order =
				((BAYER[((b % 4) + 4) % 4]?.[((a % 4) + 4) % 4] ?? 0) + 0.5) / 16
			row.push(level > order)
		}
		cells.push(row)
	}
	const pattern: DitherPattern = {
		columns: a1 - a0 + 1,
		rows: cells.length,
		cells,
		bounded: true,
	}
	return {
		path: ditherPath(pattern, { radius: options.radius ?? 0.35 }),
		transform: [cell, a0, b0],
		ground:
			foot > low
				? {
						x: left - unit,
						y: low,
						width: right - left + 2 * unit,
						height: foot - low,
					}
				: null,
	}
}
