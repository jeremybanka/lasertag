import { hash } from "../../../src/random.ts"
import { sigilPath, sigilSeed } from "../../../src/sigils.ts"
import { firPath } from "../../firs.ts"
import type { Fir, Finish } from "./cards.ts"

export function sign(id: string, size: number, cells: number, ink = 0.3) {
	return sigilPath({ seed: sigilSeed(id), cells, ink }, size)
}

// All the trees continue past the sill. The turning belongs to the
// dither lattice in firPath, so the window itself stays square.
export function branches(
	fir: Fir,
	w: number,
	h: number,
	seed: number,
	boughs: number,
) {
	const grove = fir === "stand"
	const close = fir === "bough" || fir === "margin"
	const height = close
		? Math.min(h * 1.32, w * 3.5)
		: Math.min(h * 0.78, w * 1.85)
	const result = new Path2D()
	const trees = grove
		? ([
				[0.18, 0.69],
				[0.78, 0.84],
				[0.44, 1],
			] as const)
		: ([[close ? 1.04 : 0.5, 1]] as const)
	for (const [i, [center, scale]] of trees.entries()) {
		const tall = height * scale
		const x = w * center
		result.addPath(
			firPath({
				left: x - tall * 0.4,
				right: x + tall * 0.4,
				spacing: tall,
				seed: seed + i,
				lean: (hash(i, 3, seed) - 0.5) * 0.055,
				height: tall,
				base: h + tall * (0.11 + 0.03 * i),
				foot: 0,
				cell: Math.max(2, tall / (close ? 88 : 76)),
				boughs,
				ragged: 0,
				spread: 0.32,
				gain: 1.12,
			}),
		)
	}
	return result
}

function noise() {
	const tile = document.createElement("canvas")
	tile.width = tile.height = 192
	const ctx = tile.getContext("2d")!
	const image = ctx.createImageData(192, 192)
	for (let i = 0; i < image.data.length; i += 4) {
		const v = Math.round(hash(i / 4, 7, 31) * 255)
		image.data.set([v, v, v, 255], i)
	}
	ctx.putImageData(image, 0, 0)
	return tile
}
let grain: HTMLCanvasElement | undefined

function surface(canvas: HTMLCanvasElement, w: number, h: number) {
	const ratio = Math.min(devicePixelRatio, 2)
	canvas.width = Math.max(1, Math.round(w * ratio))
	canvas.height = Math.max(1, Math.round(h * ratio))
	const ctx = canvas.getContext("2d")!
	ctx.scale(ratio, ratio)
	return ctx
}

// Static textures are rebuilt only when the cut, controls or layout change.
// Two layers let us clear a real hole in the noise while the sky keeps moving.
export function glaze(
	texture: HTMLCanvasElement,
	edge: HTMLCanvasElement | undefined,
	cuts: Path2D[],
	finish: Finish,
	contrast: number,
) {
	const { clientWidth: w, clientHeight: h } = texture.parentElement!
	const pane = surface(texture, w, h)
	pane.fillStyle = pane.createPattern((grain ??= noise()), "repeat")!
	pane.fillRect(0, 0, w, h)
	pane.globalCompositeOperation = "destination-out"
	if (!edge) return
	const lip = surface(edge, w, h)
	for (const path of cuts) {
		pane.fill(path)
		if (finish === "clear") continue
		if (finish === "polish") {
			// A narrow reflection on the lower lip, shade on the upper.
			lip.save()
			lip.translate(0, 0.8)
			lip.fillStyle = `rgb(255 255 255 / ${contrast * 1.6})`
			lip.fill(path)
			lip.translate(0, -1.6)
			lip.fillStyle = `rgb(0 0 0 / ${contrast * 0.95})`
			lip.fill(path)
			lip.restore()
			lip.globalCompositeOperation = "destination-out"
			lip.fill(path)
			lip.globalCompositeOperation = "source-over"
		}
		lip.fillStyle =
			finish === "frost"
				? `rgb(255 255 255 / ${contrast})`
				: `rgb(7 10 15 / ${contrast})`
		lip.fill(path)
	}
}
