import { clamp, noise, smooth } from "./random.ts"

/** Contour lines over made-up land: the same seed is always the same land. */
export type LandOptions = {
	seed: number
	/** Pixels across one hill, about. */
	scale: number
	/** How many heights are drawn. */
	levels: number
	/** Line width in pixels. */
	width?: number | undefined
	/** Every how many lines one is drawn heavier; 0 for none. */
	index?: number | undefined
	style?: `bands` | `lines` | `ticks` | undefined
	/** Where the land is: 1 for full relief, 0 for flat. In shares of the screen. */
	relief?: ((x: number, y: number) => number) | undefined
}

export type Box = { left: number; top: number; right: number; bottom: number }

export type Land = {
	columns: number
	rows: number
	heights: Float32Array
	/** How far each point is from type: 0 on the shelf under it, 1 well clear. */
	open: Float32Array
	options: LandOptions
}

/** Pixels between the points the land is worked out at. */
export const STEP = 6

/**
 * Works out the land. It flattens into a shelf wherever type sits (`clear`),
 * at a height between two lines, so the contours bend round the words
 * instead of being cut off by them.
 */
export function surveyLand(
	w: number,
	h: number,
	options: LandOptions,
	clear: Box[],
): Land {
	const columns = Math.ceil(w / STEP) + 2
	const rows = Math.ceil(h / STEP) + 2
	const heights = new Float32Array(columns * rows)
	const open = new Float32Array(columns * rows)
	const { seed, scale, levels } = options
	const shelf = (Math.floor(levels / 2) + 0.5) / levels
	for (let j = 0; j < rows; j++) {
		for (let i = 0; i < columns; i++) {
			const px = i * STEP
			const py = j * STEP
			const x = px / scale
			const y = py / scale
			const wx = noise(x * 0.7, y * 0.7, seed + 11) - 0.5
			const wy = noise(x * 0.7, y * 0.7, seed + 23) - 0.5
			const qx = x + wx * 1.5
			const qy = y + wy * 1.5
			let height =
				noise(qx, qy, seed) * 0.62 +
				noise(qx * 2.1, qy * 2.1, seed + 5) * 0.27 +
				noise(qx * 4.3, qy * 4.3, seed + 7) * 0.11
			height = (height - 0.5) * 1.35 + 0.5
			let relief = options.relief ? options.relief(px / w, py / h) : 1
			let away = Number.POSITIVE_INFINITY
			for (const box of clear) {
				const dx = Math.max(box.left - px, px - box.right, 0)
				const dy = Math.max(box.top - py, py - box.bottom, 0)
				away = Math.min(away, Math.hypot(dx, dy))
			}
			// The shore of the shelf wanders, so it never looks like a box.
			const shore = noise(px / 150, py / 150, seed + 41) * 130
			const free = smooth(14, 210, away - shore * smooth(0, 60, away))
			open[j * columns + i] = free
			heights[j * columns + i] = shelf + (height - shelf) * clamp(relief * free)
		}
	}
	return { columns, rows, heights, open, options }
}

export type Hill = { x: number; y: number; rise: number; radius: number }

/**
 * The land with a hill raised on it. The hill is lower the nearer it comes to
 * type, and is not there at all under it, so the shelf the words stand on
 * stays level wherever the pointer goes.
 */
function raised(land: Land, hill: Hill): Float32Array {
	const heights = new Float32Array(land.heights)
	const spread = 2 * hill.radius * hill.radius
	for (let j = 0; j < land.rows; j++) {
		const dy = j * STEP - hill.y
		for (let i = 0; i < land.columns; i++) {
			const dx = i * STEP - hill.x
			const at = j * land.columns + i
			heights[at] =
				(heights[at] ?? 0) +
				hill.rise *
					(land.open[at] ?? 1) *
					Math.exp(-(dx * dx + dy * dy) / spread)
		}
	}
	return heights
}

/**
 * Land that rises only toward one side and is cropped there, so the rest of
 * the screen stays empty for type. `reach` is where it starts, in shares.
 */
export function reliefToward(
	side: `corner` | `left` | `right`,
	reach = 0.42,
): (x: number, y: number) => number {
	return (x, y) => {
		const along =
			side === `left` ? 1 - x : side === `right` ? x : x * 0.8 + y * 0.35
		return smooth(reach, reach + 0.4, along)
	}
}

/**
 * The line through every point at height `z`, as an SVG path. Each crossing
 * of a grid edge is a point, and the pieces between them are strung together
 * into as few runs as possible. With `close`, whatever is past the edges of
 * the land counts as lower, so every run is a closed shape to fill.
 */
export function contourPath(
	heights: Float32Array,
	columns: number,
	rows: number,
	z: number,
	close = false,
): string {
	const pad = close ? 1 : 0
	const wide = columns + 2 * pad
	const tall = rows + 2 * pad
	const at = (i: number, j: number): number => {
		const x = i - pad
		const y = j - pad
		if (x < 0 || y < 0 || x >= columns || y >= rows) return z - 1
		return heights[y * columns + x] ?? 0
	}
	// An edge of the grid is named by the point it starts at: even numbers run
	// right from it, odd ones run down. At most two pieces meet on an edge.
	const joins = new Map<number, number[]>()
	const join = (a: number, b: number) => {
		const from = joins.get(a)
		if (from) from.push(b)
		else joins.set(a, [b])
		const to = joins.get(b)
		if (to) to.push(a)
		else joins.set(b, [a])
	}
	for (let j = 0; j < tall - 1; j++) {
		for (let i = 0; i < wide - 1; i++) {
			const a = at(i, j) < z
			const b = at(i + 1, j) < z
			const c = at(i + 1, j + 1) < z
			const d = at(i, j + 1) < z
			if (a === b && b === c && c === d) continue
			const start = (j * wide + i) * 2
			const ends: number[] = []
			if (a !== b) ends.push(start)
			if (b !== c) ends.push(start + 3)
			if (c !== d) ends.push(start + wide * 2)
			if (a !== d) ends.push(start + 1)
			for (let k = 0; k + 1 < ends.length; k += 2) {
				join(ends[k] as number, ends[k + 1] as number)
			}
		}
	}
	const place = (edge: number): string => {
		const start = edge >> 1
		const i = start % wide
		const j = (start - i) / wide
		const from = at(i, j)
		const to = edge & 1 ? at(i, j + 1) : at(i + 1, j)
		const along = (z - from) / (to - from)
		const x = (i - pad + (edge & 1 ? 0 : along)) * STEP
		const y = (j - pad + (edge & 1 ? along : 0)) * STEP
		return `${x.toFixed(1)} ${y.toFixed(1)}`
	}
	const parts: string[] = []
	const run = (first: number) => {
		const points = [place(first)]
		let edge = first
		for (;;) {
			const next = joins.get(edge)?.pop()
			if (next === undefined) break
			// Take the way back out too, so no piece is walked twice.
			const back = joins.get(next)
			back?.splice(back.indexOf(edge), 1)
			edge = next
			if (edge === first) break
			points.push(place(edge))
		}
		if (points.length > 1) {
			parts.push(`M${points.join(`L`)}${edge === first ? `Z` : ``}`)
		}
	}
	// Runs that end at the edge of the land first, then the closed ones.
	for (const [edge, next] of joins) if (next.length === 1) run(edge)
	for (const [edge, next] of joins) if (next.length > 0) run(edge)
	return parts.join(``)
}

/** Short ticks running downhill, longer where it is steeper. */
function ticksPath(land: Land, heights: Float32Array): string {
	const { columns, rows, options } = land
	const { levels } = options
	const parts: string[] = []
	for (let j = 0; j < rows - 1; j++) {
		for (let i = j % 2; i < columns - 1; i += 2) {
			const a = heights[j * columns + i] ?? 0
			const b = heights[j * columns + i + 1] ?? 0
			const c = heights[(j + 1) * columns + i + 1] ?? 0
			const d = heights[(j + 1) * columns + i] ?? 0
			if (
				Math.ceil(Math.min(a, b, c, d) * levels) >
				Math.floor(Math.max(a, b, c, d) * levels)
			)
				continue
			const gx = (b - a + c - d) / 2
			const gy = (d - a + c - b) / 2
			const steep = Math.hypot(gx, gy) || 1
			const long = clamp(steep * 260, 1.5, 11)
			const x = (i + 0.5) * STEP
			const y = (j + 0.5) * STEP
			parts.push(
				`M${x.toFixed(1)} ${y.toFixed(1)}l${((-gx / steep) * long).toFixed(1)} ${((-gy / steep) * long).toFixed(1)}`,
			)
		}
	}
	return parts.join(``)
}

/** One path to draw, and whether it is a line or a flat step of color. */
export type LandPath = { path: string; fill: boolean }

/** The land as paths, all to be drawn in one ink. */
export function landPaths(land: Land, hill?: Hill): LandPath[] {
	const { columns, rows, options } = land
	const { levels, style = `lines` } = options
	const heights =
		hill && Math.abs(hill.rise) > 0.002 ? raised(land, hill) : land.heights
	if (style === `ticks`) {
		return [{ path: ticksPath(land, heights), fill: false }]
	}
	const path = (z: number) => contourPath(heights, columns, rows, z)
	if (style === `lines`) {
		const lines = Array.from({ length: levels + 1 }, (_, n) => path(n / levels))
		return [{ path: lines.join(``), fill: false }]
	}
	// Cut paper: a sheet for each step away from the shelf type sits on, up
	// and down, each laid on the last so the tint builds.
	const shelf = Math.floor(levels / 2)
	const sunk = heights.map((height) => -height)
	const sheets: LandPath[] = []
	for (let n = 1; n <= levels; n++) {
		const up = n > shelf
		sheets.push({
			path: contourPath(
				up ? heights : sunk,
				columns,
				rows,
				up ? n / levels : -n / levels,
				true,
			),
			fill: true,
		})
	}
	return sheets.filter((sheet) => sheet.path !== ``)
}
