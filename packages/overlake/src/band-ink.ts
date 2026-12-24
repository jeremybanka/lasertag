import { clamp, smooth } from "./random.ts"

/** How much of a cell is felt so far from its middle, blurred by `loose`. */
const felt = (far: number, loose: number): number =>
	smooth(-loose / 2, loose / 2, far + 0.5) -
	smooth(-loose / 2, loose / 2, far - 0.5)

let sheet: HTMLCanvasElement | undefined

/**
 * Fills a canvas with a row of cells that run together, as a sigil's do: they
 * are blurred by `loose`, and the ink is wherever that comes to a half. `full`
 * says how full a cell is, so many along from the middle and up from it. Only
 * a quarter is worked out, so it is the same in every mirror.
 */
export function inkBand(
	canvas: HTMLCanvasElement,
	{ rows, loose, color }: { rows: number; loose: number; color: string },
	full: (far: number, up: number) => number,
): void {
	const context = canvas.getContext(`2d`)
	const [wide, tall] = [canvas.width, canvas.height]
	if (!context || wide === 0 || tall === 0) return
	const cell = tall / rows
	const [halfWide, halfTall] = [Math.ceil(wide / 2), Math.ceil(tall / 2)]
	const count = Math.ceil(halfWide / cell)
	const reach = Math.ceil(0.5 + loose / 2)
	const half = (rows - 1) / 2
	// A row and its mirror are as full as each other.
	const cells = Array.from({ length: half + 1 }, (_, up) =>
		Array.from({ length: count + reach + 1 }, (_unused, far) => full(far, up)),
	)
	const across = cells.map((row) => {
		const line = new Float32Array(halfWide)
		for (let px = 0; px < halfWide; px++) {
			const at = (halfWide - px - 0.5) / cell
			const near = Math.floor(at)
			for (let by = -reach; by <= reach; by++) {
				const far = near + by
				// Past the middle is the mirror of this side.
				line[px]! +=
					(row[far < 0 ? -1 - far : far] ?? 0) * felt(at - far - 0.5, loose)
			}
		}
		return line
	})
	const image = context.createImageData(wide, tall)
	const edge = Math.max(1.4, cell * 0.9)
	for (let py = 0; py < halfTall; py++) {
		const at = (tall / 2 - py - 0.5) / cell
		const shares = across.map((_, up) =>
			up === 0 ? felt(at, loose) : felt(at - up, loose) + felt(at + up, loose),
		)
		const [above, below] = [py * wide, (tall - 1 - py) * wide]
		for (let px = 0; px < halfWide; px++) {
			let sum = 0
			for (let up = 0; up <= half; up++) sum += across[up]![px]! * shares[up]!
			const ink = clamp((sum - 0.5) * edge + 0.5) * 255
			if (ink === 0) continue
			const mirror = wide - 1 - px
			for (const to of [above + px, above + mirror, below + px, below + mirror])
				image.data[to * 4 + 3] = ink
		}
	}
	sheet ??= document.createElement(`canvas`)
	sheet.width = wide
	sheet.height = tall
	const mask = sheet.getContext(`2d`)!
	mask.putImageData(image, 0, 0)
	mask.globalCompositeOperation = `source-in`
	mask.fillStyle = color
	mask.fillRect(0, 0, wide, tall)
	context.clearRect(0, 0, wide, tall)
	context.drawImage(sheet, 0, 0)
}
