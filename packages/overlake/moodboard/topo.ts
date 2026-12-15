import { parse } from "./color.ts"
import { clamp, noise, smooth } from "./random.ts"

/** Contour lines over made-up land: the same seed is always the same land. */
export type TopoOptions = {
	seed: number
	/** Pixels across one hill, about. */
	scale: number
	/** How many heights are drawn. */
	levels: number
	/** Line width in pixels. */
	width?: number | undefined
	/** Every how many lines one is drawn heavier; 0 for none. */
	index?: number | undefined
	style?: `bands` | `dashes` | `lines` | undefined
	/** Where the land is: 1 for full relief, 0 for flat. In shares of the screen. */
	relief?: ((x: number, y: number) => number) | undefined
}

export type Box = { left: number; top: number; right: number; bottom: number }

export type Land = {
	columns: number
	rows: number
	heights: Float32Array
	options: TopoOptions
}

const STEP = 6

/**
 * Works out the land. It flattens into a shelf wherever type sits (`clear`),
 * at a height between two lines, so the contours bend round the words
 * instead of being cut off by them.
 */
export function surveyLand(
	w: number,
	h: number,
	options: TopoOptions,
	clear: Box[],
): Land {
	const columns = Math.ceil(w / STEP) + 2
	const rows = Math.ceil(h / STEP) + 2
	const heights = new Float32Array(columns * rows)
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
			relief *= smooth(14, 210, away - shore * smooth(0, 60, away))
			heights[j * columns + i] = shelf + (height - shelf) * clamp(relief)
		}
	}
	return { columns, rows, heights, options }
}

export type Hill = { x: number; y: number; rise: number; radius: number }

/** Draws the land's contours in `ink`, with `hill` raised under the pointer. */
export function drawLand(
	ctx: CanvasRenderingContext2D,
	land: Land,
	ink: string,
	tints: readonly [string, string],
	hill?: Hill,
): void {
	const { columns, rows, options } = land
	const { levels, style = `lines` } = options
	let heights = land.heights
	if (hill && Math.abs(hill.rise) > 0.002) {
		heights = new Float32Array(land.heights)
		const spread = 2 * hill.radius * hill.radius
		for (let j = 0; j < rows; j++) {
			for (let i = 0; i < columns; i++) {
				const dx = i * STEP - hill.x
				const dy = j * STEP - hill.y
				const at = j * columns + i
				heights[at] =
					(heights[at] ?? 0) +
					hill.rise * Math.exp(-(dx * dx + dy * dy) / spread)
			}
		}
	}
	if (style === `bands`) {
		drawBands(ctx, heights, columns, rows, levels, tints)
		return
	}
	const thin = new Path2D()
	const heavy = new Path2D()
	const every = options.index ?? 0
	for (let j = 0; j < rows - 1; j++) {
		for (let i = 0; i < columns - 1; i++) {
			const a = heights[j * columns + i] ?? 0
			const b = heights[j * columns + i + 1] ?? 0
			const c = heights[(j + 1) * columns + i + 1] ?? 0
			const d = heights[(j + 1) * columns + i] ?? 0
			const first = Math.ceil(Math.min(a, b, c, d) * levels)
			const last = Math.floor(Math.max(a, b, c, d) * levels)
			for (let level = first; level <= last; level++) {
				const z = level / levels
				const ends: [number, number][] = []
				const x = i * STEP
				const y = j * STEP
				if (a < z !== b < z) ends.push([x + (STEP * (z - a)) / (b - a), y])
				if (b < z !== c < z)
					ends.push([x + STEP, y + (STEP * (z - b)) / (c - b)])
				if (d < z !== c < z)
					ends.push([x + (STEP * (z - d)) / (c - d), y + STEP])
				if (a < z !== d < z) ends.push([x, y + (STEP * (z - a)) / (d - a)])
				const path = every > 0 && level % every === 0 ? heavy : thin
				for (let k = 0; k + 1 < ends.length; k += 2) {
					const [p, q] = [ends[k], ends[k + 1]]
					if (!p || !q) continue
					// Dashes: ticks where the land faces away from the light.
					if (style === `dashes`) {
						if ((i + j) % 2) continue
						const gx = (b - a + c - d) / 2
						const gy = (d - a + c - b) / 2
						const steep = Math.hypot(gx, gy) || 1
						const long = clamp(steep * 260, 1.5, 11)
						path.moveTo(p[0], p[1])
						path.lineTo(p[0] - (gx / steep) * long, p[1] - (gy / steep) * long)
						continue
					}
					path.moveTo(p[0], p[1])
					path.lineTo(q[0], q[1])
				}
			}
		}
	}
	ctx.save()
	ctx.strokeStyle = ink
	ctx.lineCap = `round`
	ctx.lineWidth = options.width ?? 1.2
	ctx.stroke(thin)
	ctx.lineWidth = (options.width ?? 1.2) * 2
	ctx.stroke(heavy)
	ctx.restore()
}

/** The same land as flat steps of color, with no lines at all. */
function drawBands(
	ctx: CanvasRenderingContext2D,
	heights: Float32Array,
	columns: number,
	rows: number,
	levels: number,
	[low, high]: readonly [string, string],
): void {
	const from = parse(low)
	const to = parse(high)
	// Interpolated up to screen pixels, so each step has a clean edge.
	const { width, height } = ctx.canvas
	const ratio = ctx.getTransform().a
	const image = ctx.createImageData(width, height)
	for (let y = 0; y < height; y++) {
		const gy = y / ratio / STEP
		const j = Math.min(rows - 2, Math.floor(gy))
		const v = gy - j
		for (let x = 0; x < width; x++) {
			const gx = x / ratio / STEP
			const i = Math.min(columns - 2, Math.floor(gx))
			const u = gx - i
			const at = j * columns + i
			const top = (heights[at] ?? 0) * (1 - u) + (heights[at + 1] ?? 0) * u
			const bottom =
				(heights[at + columns] ?? 0) * (1 - u) +
				(heights[at + columns + 1] ?? 0) * u
			const z = (top * (1 - v) + bottom * v) * levels
			// The shelf type sits on is the ground itself; steps go up from it.
			const step = Math.floor(z) - Math.floor(levels / 2)
			const share = clamp(Math.abs(step) / (levels * 0.4))
			const p = (y * width + x) * 4
			for (let k = 0; k < 3; k++) {
				image.data[p + k] =
					(from[k] ?? 0) + ((to[k] ?? 0) - (from[k] ?? 0)) * share
			}
			image.data[p + 3] = 255
		}
	}
	ctx.putImageData(image, 0, 0)
}
