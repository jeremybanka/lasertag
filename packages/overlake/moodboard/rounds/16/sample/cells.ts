import { clamp, smooth } from "../../../../src/random.ts"
import type { Seen } from "./dome.ts"
import type { Pen } from "./pen.ts"

/** How much of a cell is felt so far from its middle, blurred by `loose`. */
const felt = (far: number, loose: number): number =>
	smooth(-loose / 2, loose / 2, far + 0.5) -
	smooth(-loose / 2, loose / 2, far - 0.5)

const spare = document.createElement(`canvas`)

/**
 * Cells across the middle of the page that run together, as a sigil's do.
 * They are blurred, and the ink is wherever that comes to a half. Only a
 * quarter is worked out, so it is the same in every mirror.
 */
export function meltCells(
	{ c, width, height }: Pen,
	{ rows, pitch }: { rows: number; pitch: number },
	/** How full a cell is, so many from the middle: along, and up. */
	full: (far: number, row: number) => number,
	color: string,
	loose: number,
	/** What is seen so many cells from the middle. */
	through: (far: number) => Seen,
): void {
	const ratio = c.getTransform().a
	const cell = Math.max(1, pitch * ratio)
	const [wide, tall] = [c.canvas.width, c.canvas.height]
	const [halfWide, halfTall] = [Math.ceil(wide / 2), Math.ceil(tall / 2)]
	const middle = (rows - 1) / 2
	const known = new Map<number, number[]>()
	const column = (far: number): number[] => {
		let cells = known.get(far)
		if (!cells) {
			cells = Array.from({ length: rows }, (_, y) =>
				full(far, Math.abs(y - middle)),
			)
			known.set(far, cells)
		}
		return cells
	}
	const image = c.createImageData(wide, tall)
	const line = new Float32Array(rows)
	for (let px = 0; px < halfWide; px++) {
		const { at, scale } = through((halfWide - px - 0.5) / cell)
		// Where a cell is smaller than a pixel, a pixel holds more than one.
		const blur = Math.max(loose, 1.6 / (cell * scale))
		const reach = Math.min(8, Math.ceil(0.5 + blur / 2))
		const x = Math.floor(at)
		line.fill(0)
		for (let by = -reach; by <= reach; by++) {
			const share = felt(at - x - 0.5 - by, blur)
			if (share === 0) continue
			const cells = column(x + by)
			for (let y = 0; y < rows; y++) line[y] = line[y]! + cells[y]! * share
		}
		const edge = Math.max(1.4, cell * 0.9 * scale)
		const mirror = wide - 1 - px
		// Nothing is drawn farther up than the outermost row can be felt.
		const top = (middle + 0.5 + blur) * cell * scale
		for (
			let py = Math.max(0, Math.floor(tall / 2 - top));
			py < halfTall;
			py++
		) {
			const up = (tall / 2 - py - 0.5) / (cell * scale)
			let sum = 0
			for (let y = 0; y < rows; y++)
				if (line[y] !== 0) sum += line[y]! * felt(up - (y - middle), blur)
			const ink = clamp((sum - 0.5) * edge + 0.5) * 255
			if (ink === 0) continue
			const [above, below] = [py * wide, (tall - 1 - py) * wide]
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
	c.drawImage(spare, 0, 0)
	c.restore()
}
