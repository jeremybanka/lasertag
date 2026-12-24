import { clamp, smooth } from "../../../../src/random.ts"

/** How full each cell is, from 0 to 1, by its column and row. */
export type Field = (x: number, y: number) => number

export type Sheet = {
	context: CanvasRenderingContext2D
	columns: number
	rows: number
	/** Pixels of the screen to a cell: a whole number, so that edges are crisp. */
	cell: number
}

/** How many cells fit across, once each is a whole number of pixels. */
export function cellsAcross(width: number, size: number): number {
	const ratio = devicePixelRatio || 1
	return Math.floor((width * ratio) / Math.max(1, Math.round(size * ratio)))
}

/** A canvas of so many cells, as near to `size` pixels each as is whole. */
export function sheetOf(
	canvas: HTMLCanvasElement,
	columns: number,
	rows: number,
	size: number,
): Sheet {
	const ratio = devicePixelRatio || 1
	const cell = Math.max(1, Math.round(size * ratio))
	const [width, height] = [columns * cell, rows * cell]
	if (canvas.width !== width || canvas.height !== height) {
		canvas.width = width
		canvas.height = height
		canvas.style.width = `${width / ratio}px`
		canvas.style.height = `${height / ratio}px`
	}
	return { context: canvas.getContext(`2d`)!, columns, rows, cell }
}

export const wipe = ({ context }: Sheet): void => {
	context.clearRect(0, 0, context.canvas.width, context.canvas.height)
}

/** How much of a cell is felt so far from its middle, blurred by `loose`. */
const lens = (far: number, loose: number): number =>
	smooth(-loose / 2, loose / 2, far + 0.5) -
	smooth(-loose / 2, loose / 2, far - 0.5)

const spare = document.createElement(`canvas`)

/**
 * Cells that run together, as a sigil's do. Each is as full as the field says;
 * they are blurred, and the ink is wherever that comes to a half.
 */
export function melt(
	sheet: Sheet,
	field: Field,
	color: string,
	loose = 0.9,
): void {
	const { context, columns, rows, cell } = sheet
	const [width, height] = [columns * cell, rows * cell]
	const cells = Array.from({ length: rows }, (_, y) =>
		Array.from({ length: columns }, (_unused, x) => clamp(field(x, y), 0, 1.4)),
	)
	const reach = Math.ceil(0.5 + loose / 2)
	const near = Array.from({ length: cell }, (_, at) =>
		Array.from({ length: reach * 2 + 1 }, (_unused, by) =>
			lens((at + 0.5) / cell - 0.5 - (by - reach), loose),
		),
	)
	const across = cells.map((row) => {
		const line = new Float32Array(width)
		for (let px = 0; px < width; px++) {
			const x = Math.floor(px / cell)
			const through = near[px % cell]!
			let sum = 0
			for (let by = -reach; by <= reach; by++)
				sum += (row[x + by] ?? 0) * through[by + reach]!
			line[px] = sum
		}
		return line
	})
	const image = context.createImageData(width, height)
	const edge = Math.max(2, cell * 0.9)
	for (let py = 0; py < height; py++) {
		const y = Math.floor(py / cell)
		const through = near[py % cell]!
		for (let px = 0; px < width; px++) {
			let sum = 0
			for (let by = -reach; by <= reach; by++)
				sum += (across[y + by]?.[px] ?? 0) * through[by + reach]!
			image.data[(py * width + px) * 4 + 3] =
				clamp((sum - 0.5) * edge + 0.5) * 255
		}
	}
	spare.width = width
	spare.height = height
	const mask = spare.getContext(`2d`)!
	mask.putImageData(image, 0, 0)
	mask.globalCompositeOperation = `source-in`
	mask.fillStyle = color
	mask.fillRect(0, 0, width, height)
	context.drawImage(spare, 0, 0)
}

/** Cells that stay apart, each a square as large as it is full. */
export function dots(sheet: Sheet, field: Field, color: string): void {
	const { context, columns, rows, cell } = sheet
	context.fillStyle = color
	context.beginPath()
	for (let y = 0; y < rows; y++) {
		for (let x = 0; x < columns; x++) {
			const full = clamp(field(x, y))
			if (full <= 0.02) continue
			const side = Math.max(1, Math.round(cell * full))
			const inset = Math.round((cell - side) / 2)
			context.roundRect(
				x * cell + inset,
				y * cell + inset,
				side,
				side,
				full > 0.96 ? 0 : side * 0.3,
			)
		}
	}
	context.fill()
}

/* Which of sixteen cells is the first to fill, and which the last. */
const ORDER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5]

/**
 * A tone, as cells that are on or off: the darker, the more of them. Each
 * swells as its turn comes, and does not blink.
 */
export const dither =
	(tone: Field, soft = 0.14): Field =>
	(x, y) => {
		const turn = (ORDER[(y % 4) * 4 + (x % 4)]! + 0.5) / 16
		return smooth(turn - soft, turn + soft, tone(x, y))
	}

/** The colors of the page the canvas is on, as they are now. */
export function inksOf(canvas: HTMLElement) {
	const style = getComputedStyle(canvas)
	const read = (name: string): string => style.getPropertyValue(name).trim()
	return {
		fill: read(`--color-fill`),
		onFill: read(`--color-on-fill`),
		ink: read(`--fg-color`),
		soft: read(`--fg-soft-2`),
		page: read(`--bg-color`),
		trough: read(`--bg-soft-3`),
	}
}
export type Inks = ReturnType<typeof inksOf>
