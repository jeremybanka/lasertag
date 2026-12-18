import { parse } from "./color.ts"
import type { Box, Hill, Land, LandOptions } from "../src/contours.ts"
import { STEP, surveyLand as survey } from "../src/contours.ts"
import { clamp } from "../src/random.ts"

export type { Box, Hill, Land }
/** The first round also drew land as flat bands, which the library dropped. */
export type TopoOptions = Omit<LandOptions, `style`> & {
	style?: `bands` | `lines` | `ticks` | undefined
}

/** The land itself is the same however it is drawn. */
export function surveyLand(
	width: number,
	height: number,
	options: TopoOptions,
	clear: Box[],
): Land {
	return survey(width, height, options as LandOptions, clear)
}

/** Draws the land's contours in `ink`, with `hill` raised under the pointer. */
export function drawLand(
	ctx: CanvasRenderingContext2D,
	land: Land,
	ink: string,
	tints: readonly [string, string],
	hill?: Hill,
): void {
	const { columns, rows, options } = land
	const { levels } = options
	const style = (options as TopoOptions).style ?? `lines`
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
					if (style === `ticks`) {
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
