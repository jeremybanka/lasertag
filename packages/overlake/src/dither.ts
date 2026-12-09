/**
 * Dithered backdrops: a field that is solid at the bottom of a screen and
 * thins out as it climbs, drawn in big cells rather than pixels.
 *
 * A threshold pattern decides which cells are on, exactly as ordered
 * dithering does for a gradient. The cells are then drawn as one shape whose
 * corners are rounded, outward and inward, while every edge stays crisp. The
 * result is an SVG meant to be used as a mask, so its color comes from CSS
 * and follows the palette.
 */

/** Which threshold pattern decides the order cells switch on in. */
export type DitherMatrix = `bayer2` | `bayer4` | `bayer8` | `cluster` | `noise`

export type DitherOptions = {
	matrix?: DitherMatrix | undefined
	/** How many cells tall the fade is. */
	rows?: number | undefined
	/** Solid rows under the fade. */
	floor?: number | undefined
	/** Corner radius as a share of a cell, from 0 (square) to 0.5 (round). */
	radius?: number | undefined
	/** Round the inward corners too, so neighboring cells melt together. */
	melt?: boolean | undefined
	/** 1 thins evenly. Above 1 it thins sooner; below 1 it stays full longer. */
	falloff?: number | undefined
	/** How many rows the top of the fade rises and falls by across the tile. */
	swell?: number | undefined
	/** How many cells wide one rise and fall is. */
	swellPeriod?: number | undefined
	/** Picks the `noise` pattern, and where the swell starts. */
	seed?: number | undefined
}

export type DitherPattern = {
	columns: number
	rows: number
	/** `cells[y][x]`, with row 0 at the top. */
	cells: boolean[][]
	/**
	 * Nothing past the edges, on every side. Without it the pattern repeats
	 * sideways and is solid underneath, as a field rising from the bottom is.
	 */
	bounded?: boolean
	/**
	 * Cells known to be on, `[x0, y0, x1, y1]` with the ends excluded. The
	 * path draws them as one rectangle instead of cell by cell.
	 */
	solid?: [number, number, number, number]
}

/** Halftone order: each 4 by 4 block grows one dot from its middle. */
const CLUSTER = [
	[12, 5, 6, 13],
	[4, 0, 1, 7],
	[11, 3, 2, 8],
	[15, 10, 9, 14],
]

function bayer(size: number): number[][] {
	let matrix = [[0]]
	while (matrix.length < size) {
		const n = matrix.length
		const next: number[][] = []
		for (let y = 0; y < n * 2; y++) {
			const row: number[] = []
			for (let x = 0; x < n * 2; x++) {
				const quadrant = [0, 2, 3, 1][(y < n ? 0 : 2) + (x < n ? 0 : 1)] ?? 0
				row.push(4 * (matrix[y % n]?.[x % n] ?? 0) + quadrant)
			}
			next.push(row)
		}
		matrix = next
	}
	return matrix
}

/** A repeatable pseudo-random number in [0, 1) for a cell. */
function hash(x: number, y: number, seed: number): number {
	let h = Math.imul(x + 1, 374761393) ^ Math.imul(y + 1, 668265263)
	h = Math.imul(h ^ (seed + 1), 1274126177)
	h ^= h >>> 15
	h = Math.imul(h, 2246822519)
	h ^= h >>> 13
	return (h >>> 0) / 4294967296
}

function gcd(a: number, b: number): number {
	return b === 0 ? a : gcd(b, a % b)
}

/** Which cells are on. The pattern repeats sideways every `columns` cells. */
export function ditherPattern(options: DitherOptions = {}): DitherPattern {
	const matrixName = options.matrix ?? `bayer4`
	const fade = Math.max(1, Math.round(options.rows ?? 14))
	const floor = Math.max(0, Math.round(options.floor ?? 0))
	const falloff = options.falloff ?? 1
	const swell = options.swell ?? 0
	const seed = options.seed ?? 0

	const matrix =
		matrixName === `cluster`
			? CLUSTER
			: matrixName === `noise`
				? null
				: bayer(Number(matrixName.slice(5)))
	const period = matrix ? matrix.length : 16
	const levels = period * period
	const swellPeriod = Math.max(
		period,
		Math.round(options.swellPeriod ?? period * 6),
	)
	// One tile has to hold a whole number of both repeats.
	const columns =
		swell === 0 ? period : (period * swellPeriod) / gcd(period, swellPeriod)
	const rows = floor + fade + Math.ceil(Math.abs(swell))

	const threshold = (x: number, y: number): number =>
		matrix
			? ((matrix[y % period]?.[x % period] ?? 0) + 0.5) / levels
			: hash(x % columns, y, seed)

	const cells: boolean[][] = []
	for (let y = 0; y < rows; y++) {
		const fromBottom = rows - 1 - y
		const row: boolean[] = []
		for (let x = 0; x < columns; x++) {
			if (fromBottom < floor) {
				row.push(true)
				continue
			}
			const wave = Math.sin(((x + seed * 7) / swellPeriod) * Math.PI * 2)
			const height = fade + swell * wave
			const climbed = (fromBottom - floor + 0.5) / height
			const level = climbed >= 1 ? 0 : (1 - climbed) ** falloff
			row.push(level > threshold(x, fromBottom))
		}
		cells.push(row)
	}
	return { columns, rows, cells }
}

export type FrostOptions = {
	/** The pattern's size in cells. */
	columns: number
	rows: number
	/**
	 * Where the content is, in cells: `[x0, y0, x1, y1]`, which need not be
	 * whole. Every cell the content touches is on.
	 */
	content: [number, number, number, number]
	/** How many cells past the content the frost reaches. */
	bleed: number
	/** 1 thins evenly. Above 1 it thins sooner. */
	falloff?: number | undefined
	seed?: number | undefined
}

/**
 * Frost: solid wherever the content is, thinning into noise past its edges,
 * so the dither never crosses what it sits behind. How likely a cell is to
 * be on falls with its distance from the content; which cells are on is
 * decided half by noise and half by ordered dithering, which keeps the
 * edge from clumping.
 */
export function frostPattern(options: FrostOptions): DitherPattern {
	const { columns, rows, bleed } = options
	const [cx0, cy0, cx1, cy1] = options.content
	const falloff = options.falloff ?? 1.4
	const seed = options.seed ?? 0
	const order = bayer(4)
	const solid: [number, number, number, number] = [
		Math.max(0, Math.floor(cx0)),
		Math.max(0, Math.floor(cy0)),
		Math.min(columns, Math.ceil(cx1)),
		Math.min(rows, Math.ceil(cy1)),
	]
	const cells: boolean[][] = []
	for (let y = 0; y < rows; y++) {
		const row: boolean[] = []
		for (let x = 0; x < columns; x++) {
			const dx = Math.max(cx0 - (x + 1), x - cx1, 0)
			const dy = Math.max(cy0 - (y + 1), y - cy1, 0)
			const distance = Math.hypot(dx, dy)
			const touches = x + 1 > cx0 && x < cx1 && y + 1 > cy0 && y < cy1
			if (touches) {
				row.push(true)
				continue
			}
			const level = Math.max(0, 1 - (distance + 0.5) / bleed) ** falloff
			const threshold =
				0.5 * hash(x, y, seed) +
				0.5 * (((order[y % 4]?.[x % 4] ?? 0) + 0.5) / 16)
			row.push(level > threshold)
		}
		cells.push(row)
	}
	return { columns, rows, cells, bounded: true, solid }
}

const number = (value: number): string =>
	String(Math.round(value * 1000) / 1000)

/**
 * The pattern as an SVG path, one unit to a cell.
 *
 * Each cell is drawn on its own and reaches a hair into any neighbor that is
 * also on, so no seam shows between them. A corner is rounded only where
 * both cells beside it are off. With `melt`, the notch where two on cells
 * meet at a right angle is filled with the same curve turned inside out.
 */
export function ditherPath(
	pattern: DitherPattern,
	options: Pick<DitherOptions, `melt` | `radius`> = {},
): string {
	const { columns, rows, cells, bounded, solid } = pattern
	const r = Math.min(Math.max(options.radius ?? 0.35, 0), 0.5)
	const melt = options.melt ?? true
	const overlap = 0.03
	// Sideways the pattern wraps. Under it is more of the same; over it,
	// nothing. Bounded, there is nothing past any edge.
	const on = (x: number, y: number): boolean => {
		if (bounded) return cells[y]?.[x] ?? false
		if (y < 0) return false
		if (y >= rows) return true
		return cells[y]?.[((x % columns) + columns) % columns] ?? false
	}
	// Inside the solid block, a cell's every neighbor is on too, so the
	// block's rectangle already draws it.
	const covered = (x: number, y: number): boolean =>
		solid !== undefined &&
		x > solid[0] &&
		y > solid[1] &&
		x < solid[2] - 1 &&
		y < solid[3] - 1
	const parts: string[] = []
	if (solid) {
		const [x0, y0, x1, y1] = solid
		parts.push(
			`M${number(x0)} ${number(y0)}H${number(x1)}V${number(y1)}H${number(x0)}Z`,
		)
	}
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			if (covered(x, y)) continue
			const [up, right, down, left] = [
				on(x, y - 1),
				on(x + 1, y),
				on(x, y + 1),
				on(x - 1, y),
			]
			if (on(x, y)) {
				const x0 = x - (left ? overlap : 0)
				const x1 = x + 1 + (right ? overlap : 0)
				const y0 = y - (up ? overlap : 0)
				const y1 = y + 1 + (down ? overlap : 0)
				const tl = up || left ? 0 : r
				const tr = up || right ? 0 : r
				const br = down || right ? 0 : r
				const bl = down || left ? 0 : r
				const arc = (radius: number, toX: number, toY: number): string =>
					radius > 0
						? `A${number(radius)} ${number(radius)} 0 0 1 ${number(toX)} ${number(toY)}`
						: ``
				parts.push(
					`M${number(x0 + tl)} ${number(y0)}`,
					`H${number(x1 - tr)}`,
					arc(tr, x1, y0 + tr),
					`V${number(y1 - br)}`,
					arc(br, x1 - br, y1),
					`H${number(x0 + bl)}`,
					arc(bl, x0, y1 - bl),
					`V${number(y0 + tl)}`,
					arc(tl, x0 + tl, y0),
					`Z`,
				)
				continue
			}
			if (!melt || r === 0) continue
			// An off cell: fill each corner that on cells wrap around.
			const corners: [number, number, boolean, boolean][] = [
				[-1, -1, left, up],
				[1, -1, right, up],
				[1, 1, right, down],
				[-1, 1, left, down],
			]
			for (const [sx, sy, beside, above] of corners) {
				if (!beside || !above || !on(x + sx, y + sy)) continue
				// The corner point, and the directions that lead into this cell.
				const cx = x + (sx > 0 ? 1 : 0)
				const cy = y + (sy > 0 ? 1 : 0)
				const ix = -sx
				const iy = -sy
				const start = `M${number(cx - ix * overlap)} ${number(cy - iy * overlap)}`
				const curve = `A${number(r)} ${number(r)} 0 0 0`
				// Every shape is wound clockwise. One wound the other way would
				// cancel out wherever it overlaps its neighbors.
				if (ix * iy > 0) {
					parts.push(
						start,
						`H${number(cx + ix * r)}`,
						`V${number(cy)}`,
						`${curve} ${number(cx)} ${number(cy + iy * r)}`,
						`H${number(cx - ix * overlap)}`,
						`Z`,
					)
				} else {
					parts.push(
						start,
						`V${number(cy + iy * r)}`,
						`H${number(cx)}`,
						`${curve} ${number(cx + ix * r)} ${number(cy)}`,
						`V${number(cy - iy * overlap)}`,
						`Z`,
					)
				}
			}
		}
	}
	return parts.filter(Boolean).join(``)
}

export type DitherMask = {
	/** A `url(...)` value for `mask-image`. */
	image: string
	columns: number
	rows: number
}

const masks = new Map<string, DitherMask>()

/**
 * The pattern as a mask image that repeats sideways.
 *
 * The tile has one empty row above the pattern. A browser that draws the
 * tile small lets its solid bottom edge bleed into its top edge, as a
 * hairline; the empty row is there so that edge can be trimmed off without
 * touching a cell. `rows` counts it.
 */
export function ditherMask(options: DitherOptions = {}): DitherMask {
	const key = JSON.stringify(options)
	const known = masks.get(key)
	if (known) return known
	const pattern = ditherPattern(options)
	const svg = [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 -1 ${pattern.columns} ${pattern.rows + 1}" preserveAspectRatio="none">`,
		`<path d="${ditherPath(pattern, options)}"/>`,
		`</svg>`,
	].join(``)
	const mask = {
		image: `url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
		columns: pattern.columns,
		rows: pattern.rows + 1,
	}
	masks.set(key, mask)
	return mask
}
