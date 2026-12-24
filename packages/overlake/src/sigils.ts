import type { DitherPattern } from "./dither.ts"
import { ditherPath } from "./dither.ts"
import { clamp, hash, noise, smooth } from "./random.ts"
import { condensedName } from "./sigil-alias.ts"

/**
 * Sigils: square signs, drawn by diffusion, somewhere between a wheel cut
 * into an old calendar staff and an ink blot.
 *
 * Every point is folded into one eighth of the square before anything is
 * decided, the dither's order included, so a sigil is the same under every
 * quarter turn and in every mirror. The mirrors are what make a blot of it.
 * They also rule out pinwheels, the swastika among them, which a sign that
 * only turned could fall into by chance.
 */
export const SIGIL_FAMILIES = [
	`wheel`,
	`stave`,
	`knot`,
	`bough`,
	`between`,
	`blot`,
] as const
export type SigilFamily = (typeof SIGIL_FAMILIES)[number]

export type SigilOptions = {
	seed: number
	family?: SigilFamily | undefined
	/** Cells along one side. Odd, so that there is a middle one. Under 15, names start to share signs. */
	cells?: number | undefined
	/** 0: cut with a knife. 1: spilled. */
	ink?: number | undefined
}

const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5],
]

/** The share of edge cells that fully spilled ink would wear. */
const WEAR = 0.6

const INK: Record<SigilFamily, number> = {
	wheel: 0.12,
	stave: 0.1,
	knot: 0.15,
	bough: 0.2,
	between: 0.55,
	blot: 1,
}

/** How solid the sigil is at `u` out from the middle and `v` off the axis. */
type Field = (u: number, v: number) => number

/**
 * A sigil's parts, from its seed. `u` is how far out a point is, measured so
 * that a ring is a square, and `v` how far it is off the nearer axis, both
 * from 0 to 1. `t` is the width of a stroke.
 */
function compose(
	family: SigilFamily,
	seed: number,
	ink: number,
	t: number,
): Field {
	let drawn = 0
	const roll = () => hash(++drawn, 9, seed)
	const pick = (low: number, high: number) => low + roll() * (high - low)
	const chance = (share: number) => roll() < share
	const parts: Field[] = []
	const within = (x: number, low: number, high: number) =>
		clamp((Math.min(x - low, high - x) / t) * 2 + 1)
	const ring = (at: number, from = 0, to = 1, wide = 1) =>
		parts.push((u, v) =>
			Math.min(within(u, at - t * wide, at), within(v / (u || 1), from, to)),
		)
	const spoke = (from: number, to: number, wide = 0.5) =>
		parts.push((u, v) => Math.min(within(u, from, to), within(v, -1, t * wide)))
	const diagonal = (from: number, to: number, wide = 0.7) =>
		parts.push((u, v) =>
			Math.min(within(u, from, to), within(u - v, -1, t * wide)),
		)
	/** A bar across the spoke, as on a stave. */
	const bar = (at: number, long: number) =>
		parts.push((u, v) => Math.min(within(u, at - t, at), within(v, -1, long)))
	/** A lozenge about the middle, or the chevrons it leaves on the arms. */
	const lozenge = (at: number, from = 0, to = 1) =>
		parts.push((u, v) =>
			Math.min(within(u + v, at - t * 1.4, at), within(u, from, to)),
		)
	/** A solid corner, which is what keeps a sign square. */
	const corner = (size: number) =>
		parts.push((u, v) => within(u + v, 2 - size, 3))
	const hub = () => {
		const size = pick(0.12, 0.24)
		const square = chance(0.5)
		const hollow = chance(0.5)
		parts.push((u, v) => {
			const out = square ? u : u + v
			return within(out, hollow ? size - t : -1, size)
		})
	}

	if (family === `wheel` || (family === `between` && chance(0.6))) {
		const open = chance(0.45)
		ring(1, open && chance(0.5) ? 0.35 : 0, open ? 0.78 : 1, 1.2)
		const inner = pick(0.4, 0.66)
		if (chance(0.75)) ring(inner)
		const start = chance(0.5) ? 0 : pick(0.18, 0.34)
		if (chance(0.8)) spoke(start, 1)
		else spoke(inner, 1)
		if (chance(0.7)) diagonal(chance(0.5) ? inner : start, 1)
		hub()
	} else if (family === `stave` || family === `between`) {
		spoke(0, 1)
		const bars = 1 + Math.floor(roll() * 3)
		for (let i = 0; i < bars; i++) bar(1 - i * pick(0.2, 0.3), pick(0.16, 0.5))
		if (chance(0.75)) diagonal(pick(0, 0.2), pick(0.55, 1))
		if (chance(0.5)) lozenge(pick(0.4, 0.8))
		if (chance(0.4)) corner(pick(0.3, 0.7))
		else if (chance(0.6)) ring(1, pick(0.55, 0.75), 1)
		hub()
	} else if (family === `knot`) {
		const rings = 3 + Math.floor(roll() * 2)
		for (let i = 0; i < rings; i++) {
			const at = 1 - (i * 0.86) / rings
			// Each ring is cut where the next is joined, like a maze.
			if ((i + Math.floor(seed)) % 2) ring(at, 0, pick(0.55, 0.86))
			else ring(at, pick(0.2, 0.46), 1)
		}
		if (chance(0.6)) spoke(pick(0, 0.5), pick(0.7, 1))
		else diagonal(pick(0, 0.4), pick(0.7, 1))
	} else if (family === `bough`) {
		let at = pick(1.62, 1.94)
		const count = 3 + Math.floor(roll() * 2)
		for (let i = 0; i < count; i++) {
			lozenge(at, 0, 1)
			at -= pick(0.3, 0.52)
		}
		if (chance(0.5)) corner(pick(0.3, 0.6))
		if (chance(0.35)) ring(1, pick(0, 0.5), pick(0.7, 1))
		if (chance(0.7)) spoke(pick(0, 0.2), 1)
		else hub()
		if (chance(0.5)) bar(1, pick(0.14, 0.34))
		if (chance(0.4)) diagonal(0, pick(0.4, 0.8))
	}

	const grain = pick(2.2, 3.4)
	const reach = pick(0.86, 1.04)
	return (u, v) => {
		const wx = noise(u * 3, v * 3, seed + 31) - 0.5
		const wy = noise(u * 3, v * 3, seed + 47) - 0.5
		const n =
			noise((u + wx * 0.5) * grain, (v + wy * 0.5) * grain, seed + 3) * 0.7 +
			noise(u * grain * 2.3, v * grain * 2.3, seed + 5) * 0.3
		const cut = Math.max(0, ...parts.map((part) => part(u, v)))
		const worn = cut * (1 - ink * 0.95 * smooth(0.48, 0.74, n))
		const pool = smooth(0.46, 0.6, n) * smooth(reach + 0.08, reach - 0.1, u)
		return Math.max(worn, pool * smooth(0.15, 0.75, ink))
	}
}

function fill(options: SigilOptions, seed: number): DitherPattern {
	const family = options.family ?? `between`
	const ink = options.ink ?? INK[family]
	const cells = (options.cells ?? 27) | 1
	const half = (cells - 1) / 2
	// A stroke is whole cells wide, so a straight one has straight edges.
	const stroke = Math.max(1, Math.round(cells / 13)) / half
	const field = compose(family, seed, ink, stroke)

	// One eighth of the square, `a` cells out and `b` off the nearer axis.
	const order = (a: number, b: number) =>
		((BAYER[b % 4]?.[a % 4] ?? 0) + 0.5) / 16
	const levels: number[][] = []
	for (let a = 0; a <= half; a++) {
		levels.push(
			Array.from({ length: a + 1 }, (_, b) => field(a / half, b / half)),
		)
	}
	const on = (a: number, b: number): boolean => {
		const [far, near] = [Math.max(a, b), Math.min(a, b)]
		return (levels[far]?.[near] ?? 0) > order(far, near)
	}
	// Wear: some of the cells along its edges are knocked out or filled in.
	// With few cells the parts alone repeat, and this is what tells two signs
	// made of the same parts from each other.
	const worn = levels.map((row, a) =>
		row.map((level, b) => {
			const now = on(a, b)
			const edge = [
				[a - 1, b],
				[a + 1, b],
				[a, b - 1],
				[a, b + 1],
			].some(
				([x = 0, y = 0]) =>
					Math.max(x, y) <= half && on(Math.abs(x), Math.abs(y)) !== now,
			)
			if (!edge || hash(a, b, seed + 71) >= ink * WEAR) return level
			return now ? 0 : 1
		}),
	)

	const rows: boolean[][] = []
	for (let j = -half; j <= half; j++) {
		const row: boolean[] = []
		for (let i = -half; i <= half; i++) {
			const a = Math.max(Math.abs(i), Math.abs(j))
			const b = Math.min(Math.abs(i), Math.abs(j))
			row.push((worn[a]?.[b] ?? 0) > order(a, b))
		}
		rows.push(row)
	}
	return { columns: cells, rows: cells, cells: rows, bounded: true }
}

const share = ({ cells }: DitherPattern) =>
	cells.flat().filter(Boolean).length / cells.flat().length

/**
 * How full the corners are, out of the part of the square furthest from its
 * middle and from its axes.
 */
function corners({ cells }: DitherPattern): number {
	const middle = (cells.length - 1) / 2
	const found = cells.flatMap((row, b) =>
		row.filter(
			(_, a) =>
				Math.min(Math.abs(a - middle), Math.abs(b - middle)) / middle >= 0.56,
		),
	)
	return found.filter(Boolean).length / found.length
}

/** How much of the outermost row is on. All four sides are alike. */
const rim = ({ cells }: DitherPattern) =>
	(cells[0] ?? []).filter(Boolean).length / cells.length

/**
 * How far a sigil is from being one that is drawn: 0 if it is neither bare nor
 * clotted, has something in its corners, and is not closed all the way round.
 */
export const offBalance = (pattern: DitherPattern): number =>
	Math.max(0, Math.abs(share(pattern) - 0.42) - 0.13) +
	Math.max(0, 0.3 - corners(pattern)) * 2 +
	Math.max(0, rim(pattern) - 0.86)

const settled = new Map<string, number>()

/**
 * The seed that is drawn for the seed that was asked for. One that comes out
 * bare or clotted is passed over, and so are two others: one with nothing in
 * its corners, since it would not be square, and four flared arms by
 * themselves are a medal somebody else has used; and one closed all the way
 * round, which reads as a frame before it reads as a sign.
 */
function settle(options: SigilOptions): number {
	const key = [options.seed, options.family, options.cells, options.ink].join()
	const known = settled.get(key)
	if (known !== undefined) return known
	let best = { seed: options.seed, off: Number.POSITIVE_INFINITY }
	for (let tries = 0; tries < 24; tries++) {
		const seed = options.seed + tries * 1009
		const pattern = fill(options, seed)
		const off = offBalance(pattern)
		if (off < best.off) best = { seed, off }
		if (off === 0) break
	}
	if (settled.size > 2000) settled.clear()
	settled.set(key, best.seed)
	return best.seed
}

/** The sigil's cells. */
export function sigilPattern(options: SigilOptions): DitherPattern {
	return fill(options, settle(options))
}

/** The sigil as an SVG path, `size` units to a side. */
export function sigilPath(options: SigilOptions, size: number): string {
	const pattern = sigilPattern(options)
	return ditherPath(pattern, { scale: size / pattern.columns })
}

/**
 * The seed for a name, or an id: the same text is always the same sigil,
 * whatever its capitals and however many spaces are in it. Two
 * names can share one, though rarely, so a sigil helps to tell things apart
 * and proves nothing.
 */
export function sigilSeed(name: string): number {
	let seed = 2166136261
	for (const letter of condensedName(name)) {
		seed = Math.imul(seed ^ (letter.codePointAt(0) ?? 0), 16777619)
	}
	return seed >>> 0
}

/**
 * How a name is always drawn. A sign is known by its shape, so a name has one
 * shape at every size and in every place, and nothing may ask for another.
 * Eleven cells is the fewest that tells people apart: among a hundred, two
 * share a sign about once in five such hundreds, where nine cells would have
 * six pairs do so. And it is the most that a row of a list has room for, at
 * two pixels to a cell. Changing this gives everyone a new sign.
 */
export function namedSigil(name: string): SigilOptions {
	return { seed: sigilSeed(name), cells: 11, ink: 0.5 }
}
