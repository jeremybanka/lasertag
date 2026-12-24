import { clamp, hash, smooth } from "../../../../src/random.ts"
import type { Figure } from "./figures.ts"
import { whole } from "./figures.ts"
import type { Pen, Stroke } from "./pen.ts"
import { block } from "./pen.ts"
import { lerp } from "./time.ts"

/** How many cells there are to a side of something so many pixels wide. */
export function cellsFor(width: number, finer = 0): number {
	const n = width < 26 ? 7 : width < 40 ? 9 : width < 60 ? 11 : 13
	return Math.max(5, (width > 100 ? 17 : n) + finer * 2)
}

/** A figure whose strokes run through the middles of cells, `half` out. */
export const fit = (figure: Figure, half: number): Figure =>
	figure.map(
		(stroke) =>
			stroke.map((at) => Math.round((at / 6) * half)) as unknown as Stroke,
	)

/** Part of a figure that turns by itself, in degrees. */
export type Layer = { figure: Figure; degrees: number }

/**
 * Cells that stay where they are, and swell where a stroke is behind them.
 * `loose` lets the ink spread, from 0 for crisp to 1 for all but gone.
 */
export function throughCells(
	pen: Pen,
	n: number,
	layers: Layer[],
	loose = 0,
): void {
	const pitch = Math.min(pen.width, pen.height) / n
	const half = (n - 1) / 2
	const sheets = layers.map(({ figure, degrees }) => {
		const angle = (-degrees * Math.PI) / 180
		return {
			cos: Math.cos(angle),
			sin: Math.sin(angle),
			strokes: whole(figure),
		}
	})
	const reach = lerp(1, 2.6, loose)
	for (let row = 0; row < n; row++) {
		for (let column = 0; column < n; column++) {
			const [x, y] = [column - half, row - half]
			if (Math.hypot(x, y) > half + 0.8) continue
			let near = 9
			for (const { cos, sin, strokes } of sheets) {
				const [px, py] = [x * cos - y * sin, x * sin + y * cos]
				for (const [ax, ay, bx, by] of strokes) {
					const [dx, dy] = [bx - ax, by - ay]
					const long = dx * dx + dy * dy
					const along =
						long === 0 ? 0 : clamp(((px - ax) * dx + (py - ay) * dy) / long)
					near = Math.min(
						near,
						Math.hypot(px - ax - dx * along, py - ay - dy * along),
					)
				}
			}
			// The grain is the same in every mirror, as all of a sigil is.
			const [a, b] = [Math.abs(x), Math.abs(y)]
			const grain = hash(Math.max(a, b), Math.min(a, b), 5)
			const full =
				clamp((reach - near) * lerp(1.5, 0.7, loose)) ** 1.4 *
				lerp(1, 0.25 + 0.6 * grain, loose)
			block(
				pen,
				(column + 0.5) * pitch,
				(row + 0.5) * pitch,
				pitch * lerp(0.14, 0.92, full),
			)
		}
	}
}

/** How much of a cell is felt so far from its middle, blurred by `loose`. */
const lens = (far: number, loose: number): number =>
	smooth(-loose / 2, loose / 2, far + 0.5) -
	smooth(-loose / 2, loose / 2, far - 0.5)

const spare = document.createElement(`canvas`)

/**
 * Cells across the middle of the page that run together, as a sigil's do.
 * They are blurred, and the ink is wherever that comes to a half. `full` has
 * to be the same in both mirrors, since only a quarter is worked out.
 */
export function meltCells(
	{ c, width, height }: Pen,
	rows: number,
	full: (x: number, y: number) => number,
	color: string,
	loose: number,
): void {
	const ratio = c.getTransform().a
	const cell = Math.max(1, Math.round((height / rows) * ratio))
	const columns = Math.floor((width * ratio) / cell / 2) * 2
	const [wide, tall] = [columns * cell, rows * cell]
	if (wide === 0) return
	const cells = Array.from({ length: rows }, (_, y) =>
		Array.from({ length: columns }, (_unused, x) =>
			full(x - columns / 2, y - (rows - 1) / 2),
		),
	)
	const reach = Math.ceil(0.5 + loose / 2)
	const near = Array.from({ length: cell }, (_, at) =>
		Array.from({ length: reach * 2 + 1 }, (_unused, by) =>
			lens((at + 0.5) / cell - 0.5 - (by - reach), loose),
		),
	)
	const [halfWide, halfTall] = [wide / 2, Math.ceil(tall / 2)]
	const across = cells.map((row) => {
		const line = new Float32Array(halfWide)
		for (let px = 0; px < halfWide; px++) {
			const x = Math.floor(px / cell)
			const through = near[px % cell]!
			let sum = 0
			for (let by = -reach; by <= reach; by++)
				sum += (row[x + by] ?? 0) * through[by + reach]!
			line[px] = sum
		}
		return line
	})
	const image = c.createImageData(wide, tall)
	const edge = Math.max(2, cell * 0.9)
	for (let py = 0; py < halfTall; py++) {
		const y = Math.floor(py / cell)
		const through = near[py % cell]!
		const [above, below] = [py * wide, (tall - 1 - py) * wide]
		for (let px = 0; px < halfWide; px++) {
			let sum = 0
			for (let by = -reach; by <= reach; by++)
				sum += (across[y + by]?.[px] ?? 0) * through[by + reach]!
			const ink = clamp((sum - 0.5) * edge + 0.5) * 255
			const mirror = wide - 1 - px
			for (const at of [above + px, above + mirror, below + px, below + mirror])
				image.data[at * 4 + 3] = ink
		}
	}
	spare.width = wide
	spare.height = tall
	const mask = spare.getContext(`2d`)!
	mask.putImageData(image, 0, 0)
	mask.globalCompositeOperation = `source-in`
	mask.fillStyle = color
	mask.fillRect(0, 0, wide, tall)
	c.save()
	c.setTransform(1, 0, 0, 1, 0, 0)
	c.drawImage(spare, Math.round((c.canvas.width - wide) / 2), 0)
	c.restore()
}
