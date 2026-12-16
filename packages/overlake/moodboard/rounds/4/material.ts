import { glaze } from "../3/glass.ts"
import type { Finish } from "./cards.ts"

export type Print = { path: Path2D; alpha: number }

export function crosses(
	w: number,
	h: number,
	pitch: number,
	weight: number,
	row: boolean,
) {
	const path = new Path2D()
	const reach = Math.min(pitch * 0.32, 10)
	const half = weight / 2
	const columns = Math.max(1, Math.floor(w / pitch)),
		rows = row ? 1 : Math.max(1, Math.floor(h / pitch))
	for (let i = 0; i < columns; i++)
		for (let j = 0; j < rows; j++) {
			const x = w / 2 + (i - (columns - 1) / 2) * pitch,
				y = h / 2 + (j - (rows - 1) / 2) * pitch
			path.rect(x - reach, y - half, reach * 2, weight)
			path.rect(x - half, y - reach, weight, reach * 2)
		}
	return path
}

// All four finishes use the same outline. Only satin diffuses the moving
// sky. Its mask, the grain and the highlights stay fixed to the glass.
export function print(
	screen: HTMLElement,
	finish: Finish,
	prints: Print[],
	blur: number,
) {
	const texture = screen.querySelector<HTMLCanvasElement>(".grain-sky")!
	const canvas = screen.querySelector<HTMLCanvasElement>(".rim")!
	const frost = screen.querySelector<HTMLElement>(".diffuse")!
	glaze(texture, undefined, [], "clear", 0)
	const grain = texture.getContext("2d")!
	const ctx = canvas.getContext("2d")!
	const ratio = Math.min(devicePixelRatio, 2)
	canvas.width = Math.max(1, Math.round(canvas.clientWidth * ratio))
	canvas.height = Math.max(1, Math.round(canvas.clientHeight * ratio))
	ctx.scale(ratio, ratio)
	const color = getComputedStyle(screen).color
	if (finish === "satin") {
		for (const { path } of prints) ctx.fill(path)
		frost.style.maskImage = "url(" + canvas.toDataURL() + ")"
		frost.style.backdropFilter = "blur(" + blur + "px)"
		ctx.clearRect(0, 0, canvas.width, canvas.height)
	}
	for (const { path, alpha } of prints) {
		if (finish !== "ink") {
			grain.globalAlpha =
				finish === "polished" ? 1 : finish === "satin" ? 0.62 : 0.18
			grain.fill(path)
		}
		if (finish === "polished" || finish === "satin") {
			ctx.save()
			ctx.translate(0, 0.8)
			ctx.globalAlpha = Math.min(1, alpha * 1.6)
			ctx.fillStyle = "white"
			ctx.fill(path)
			ctx.translate(0, -1.6)
			ctx.globalAlpha = alpha * 0.95
			ctx.fillStyle = "#070a0f"
			ctx.fill(path)
			ctx.restore()
			ctx.globalCompositeOperation = "destination-out"
			ctx.globalAlpha = 1
			ctx.fill(path)
			ctx.globalCompositeOperation = "source-over"
		}
		ctx.fillStyle =
			finish === "ink"
				? color
				: finish === "satin" ||
					  /-(dusk|night)$/.test(screen.dataset.palette ?? "")
					? "#fffaf1"
					: "#070a0f"
		ctx.globalAlpha = alpha
		ctx.fill(path)
	}
}
