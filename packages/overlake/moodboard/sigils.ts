import type { DitherPattern } from "../src/dither.ts"
import { ditherPath } from "../src/dither.ts"
import { firShape } from "../src/firs.ts"
import { clamp, hash, noise, smooth } from "../src/random.ts"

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
export const FAMILIES = [
	`wheel`,
	`stave`,
	`knot`,
	`bough`,
	`between`,
	`blot`,
] as const
export type Family = (typeof FAMILIES)[number]

export type SigilOptions = {
	seed: number
	family?: Family | undefined
	/** Cells along one side. Odd, so that there is a middle one. */
	cells?: number | undefined
	/** 0: cut with a knife. 1: spilled. */
	ink?: number | undefined
	/** Turn the lattice 45 degrees, as the firs' is. */
	turned?: boolean | undefined
	/** How much of it has arrived, 0 to 1. */
	arrived?: number | undefined
	radius?: number | undefined
}

const BAYER = [
	[0, 8, 2, 10],
	[12, 4, 14, 6],
	[3, 11, 1, 9],
	[15, 7, 13, 5],
]

const INK: Record<Family, number> = {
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
function compose(family: Family, seed: number, ink: number, t: number): Field {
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
	const cells = (options.cells ?? 27) | 1
	const half = (cells - 1) / 2
	// A stroke is whole cells wide, so a straight one has straight edges.
	const stroke = Math.max(1, Math.round(cells / 13)) / half
	const field = compose(family, seed, options.ink ?? INK[family], stroke)
	const arrived = options.arrived ?? 1
	// Turned, the lattice has to reach the corners of the square.
	const reach = options.turned ? Math.ceil(half * Math.SQRT2) : half
	const rows: boolean[][] = []
	for (let j = -reach; j <= reach; j++) {
		const row: boolean[] = []
		for (let i = -reach; i <= reach; i++) {
			const x = Math.abs(options.turned ? (i - j) / Math.SQRT2 : i) / half
			const y = Math.abs(options.turned ? (i + j) / Math.SQRT2 : j) / half
			const u = Math.max(x, y)
			if (u > 1.001) {
				row.push(false)
				continue
			}
			const a = Math.max(Math.abs(i), Math.abs(j))
			const b = Math.min(Math.abs(i), Math.abs(j))
			const order = ((BAYER[b % 4]?.[a % 4] ?? 0) + 0.5) / 16
			// It arrives from the middle outward, in the dither's own order.
			const level =
				field(u, Math.min(x, y)) * clamp(arrived * 2.2 - u * 1.1, 0, 1)
			row.push(level > order)
		}
		rows.push(row)
	}
	return {
		columns: reach * 2 + 1,
		rows: reach * 2 + 1,
		cells: rows,
		bounded: true,
	}
}

const share = ({ cells }: DitherPattern) =>
	cells.flat().filter(Boolean).length / cells.flat().length

/**
 * How full the corners are, out of the part of the square furthest from its
 * middle and from its axes.
 */
function corners({ cells }: DitherPattern, turned: boolean): number {
	const middle = (cells.length - 1) / 2
	const half = turned ? middle / Math.SQRT2 : middle
	let all = 0
	let on = 0
	cells.forEach((row, b) => {
		row.forEach((cell, a) => {
			const [i, j] = [a - middle, b - middle]
			const x = Math.abs(turned ? (i - j) / Math.SQRT2 : i) / half
			const y = Math.abs(turned ? (i + j) / Math.SQRT2 : j) / half
			if (Math.min(x, y) < 0.56 || Math.max(x, y) > 1.001) return
			all++
			if (cell) on++
		})
	})
	return on / (all || 1)
}

/**
 * The sigil's cells. A seed that comes out bare or clotted is passed over,
 * and so is one with nothing in its corners: it would not be square, and
 * four flared arms by themselves are a medal somebody else has used.
 */
export function sigilPattern(options: SigilOptions): DitherPattern {
	const whole = { ...options, arrived: 1 }
	const turned = options.turned ?? false
	let best = { seed: options.seed, off: Number.POSITIVE_INFINITY }
	for (let tries = 0; tries < 24; tries++) {
		const seed = options.seed + tries * 1009
		const pattern = fill(whole, seed)
		const solid = share(pattern) * (turned ? 2 : 1)
		const off =
			Math.max(0, Math.abs(solid - 0.42) - 0.13) +
			Math.max(0, 0.3 - corners(pattern, turned)) * 2
		if (off < best.off) best = { seed, off }
		if (off === 0) break
	}
	return fill(options, best.seed)
}

const images = new Map<string, string>()
const toUrl = (svg: string) =>
	`url("data:image/svg+xml,${encodeURIComponent(svg)}")`

/**
 * The sigil as a mask. `inside` leaves everything but the sigil, for flat
 * ground with the sign cut out of it.
 */
export function sigilMask(options: SigilOptions, inside = false): string {
	const key = JSON.stringify([options, inside])
	const known = images.get(key)
	if (known) return known
	const pattern = sigilPattern(options)
	const path = `<path d="${ditherPath(pattern, { radius: options.radius ?? 0.35 })}"`
	const cells = (options.cells ?? 27) | 1
	const middle = pattern.columns / 2
	const placed = options.turned
		? `<g transform="translate(${cells / 2} ${cells / 2}) rotate(45) translate(${-middle} ${-middle})">`
		: `<g>`
	const drawn = `${placed}${path} fill="#000"/></g>`
	const image = toUrl(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cells} ${cells}" preserveAspectRatio="none">${
			inside
				? `<mask id="m"><rect width="${cells}" height="${cells}" fill="#fff"/>${drawn}</mask><rect width="${cells}" height="${cells}" mask="url(#m)"/>`
				: drawn
		}</svg>`,
	)
	if (images.size > 900) images.clear()
	images.set(key, image)
	return image
}

/** One fir, as a mask: a decal to put on the glass. */
export function firMask(seed: number, cells: number, boughs: number): string {
	const key = `fir ${seed} ${cells} ${boughs}`
	const known = images.get(key)
	if (known) return known
	const { path, transform } = firShape({
		seed,
		cell: 1,
		left: 0,
		right: cells * 0.7,
		base: cells,
		foot: 0,
		height: cells * 0.98,
		spacing: 9999,
		spread: 0.31,
		boughs,
		ragged: 0,
		gain: 1.2,
	})
	const [cell, a, b] = transform
	const image = toUrl(
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cells * 0.7} ${cells - 0.75}"><path transform="rotate(45) scale(${cell}) translate(${a} ${b})" d="${path}"/></svg>`,
	)
	images.set(key, image)
	return image
}

/** The same name is always the same number. */
export function seedOf(name: string): number {
	let seed = 7
	for (const letter of name) seed = (seed * 31 + letter.charCodeAt(0)) % 99991
	return seed
}
