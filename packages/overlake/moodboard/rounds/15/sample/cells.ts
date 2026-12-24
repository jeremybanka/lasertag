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

/** Where a lens takes what is behind it, and how much larger that is there. */
export type Seen = { at: number; scale: number }

/**
 * What is seen through a lens so far from its middle, from 0 to 1 at its rim.
 * It is `power` times larger in the middle, and pinched at the rim to make
 * the room, so nothing outside it moves.
 */
export function behind(out: number, power: number): Seen {
	const m = power - 1
	const at = out / (1 + m - m * out)
	return { at, scale: (1 + m) / (m * at + 1) ** 2 }
}
/** Where something comes out, that is so far from the middle of a lens. */
export const ahead = (at: number, power: number): number =>
	(power * at) / ((power - 1) * at + 1)

const spare = document.createElement(`canvas`)

/**
 * Cells across the middle of the page that run together, as a sigil's do.
 * They are blurred, and the ink is wherever that comes to a half. `full` has
 * to be the same in both mirrors, since only a quarter is worked out.
 */
export function meltCells(
	{ c, width, height }: Pen,
	{ rows, pitch }: { rows: number; pitch: number },
	full: (x: number, y: number) => number,
	color: string,
	loose: number,
	/** What is seen so many cells from the middle, if a lens is over it. */
	through?: (x: number) => Seen,
): void {
	const ratio = c.getTransform().a
	const cell = Math.max(1, Math.round(pitch * ratio))
	const columns = Math.floor((width * ratio) / cell / 2) * 2
	const [wide, tall] = [columns * cell, Math.round(height * ratio)]
	if (wide === 0) return
	const cells = Array.from({ length: rows }, (_, y) =>
		Array.from({ length: columns }, (_unused, x) =>
			full(x - columns / 2, y - (rows - 1) / 2),
		),
	)
	const reach = Math.ceil(0.5 + loose / 2)
	const [halfWide, halfTall] = [wide / 2, Math.ceil(tall / 2)]
	const scales = new Float32Array(halfWide)
	const across = cells.map(() => new Float32Array(halfWide))
	for (let px = 0; px < halfWide; px++) {
		const out = (halfWide - px - 0.5) / cell
		const seen = through?.(out) ?? { at: out, scale: 1 }
		scales[px] = Math.max(1, seen.scale)
		const at = columns / 2 - seen.at
		const x = Math.floor(at)
		for (let by = -reach; by <= reach; by++) {
			const felt = lens(at - x - 0.5 - by, loose)
			if (felt === 0) continue
			for (let y = 0; y < rows; y++)
				across[y]![px] = across[y]![px]! + (cells[y]![x + by] ?? 0) * felt
		}
	}
	const image = c.createImageData(wide, tall)
	for (let py = 0; py < halfTall; py++) {
		const [above, below] = [py * wide, (tall - 1 - py) * wide]
		const up = (py + 0.5 - tall / 2) / cell
		for (let px = 0; px < halfWide; px++) {
			const scale = scales[px]!
			const at = up / scale + rows / 2
			if (at < -reach) continue
			const y = Math.floor(at)
			let sum = 0
			for (let by = -reach; by <= reach; by++) {
				const row = across[y + by]
				if (row) sum += row[px]! * lens(at - y - 0.5 - by, loose)
			}
			const edge = Math.max(2, cell * 0.9 * scale)
			const ink = clamp((sum - 0.5) * edge + 0.5) * 255
			const mirror = wide - 1 - px
			for (const to of [above + px, above + mirror, below + px, below + mirror])
				image.data[to * 4 + 3] = ink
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
