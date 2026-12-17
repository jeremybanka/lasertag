import { sigilTokenPath, uuidBits } from "../../../src/sigil-token.ts"
import { glaze } from "../3/glass.ts"
import type { Material } from "./cards.ts"

export function engraving(id: string, size: number) {
	// The almanac counts UTC days from 1970. A recording carries its full UUID.
	const bits =
		id.length === 10
			? (Date.parse(id) / 86400000).toString(2).padStart(16, "0")
			: uuidBits(id)
	return sigilTokenPath(bits, size)
}
export type Cut = { path: Path2D; small?: boolean }
export function mark(
	uuid: string,
	x: number,
	y: number,
	size: number,
	small = false,
): Cut {
	const path = new Path2D()
	path.addPath(
		new Path2D(engraving(uuid, size)),
		new DOMMatrix().translate(x - size / 2, y - size / 2),
	)
	return { path, small }
}

export function cross(
	path: Path2D,
	x: number,
	y: number,
	size: number,
	weight: number,
) {
	path.rect(x - size / 2, y - weight / 2, size, weight)
	path.rect(x - weight / 2, y - size / 2, weight, size)
}

// The sky animates underneath a fixed stencil. Only the lip and grain
// relief change with scale. All cuts share a single tint and blend mode.
export function coat(
	pane: HTMLElement,
	cuts: Cut[],
	material: Material,
	edge: number,
) {
	const texture = pane.querySelector<HTMLCanvasElement>(".grain-sky")!
	const lip = pane.querySelector<HTMLCanvasElement>(".rim")!
	const relief = pane.querySelector<HTMLElement>(".relief")!
	glaze(texture, undefined, [], "clear", 0)
	if (!cuts.length) return
	const grain = texture.getContext("2d")!
	lip.width = texture.width
	lip.height = texture.height
	const ctx = lip.getContext("2d")!
	const scale = Math.min(devicePixelRatio, 2)
	ctx.scale(scale, scale)
	const combined = new Path2D()
	for (const cut of cuts) combined.addPath(cut.path)
	ctx.fill(combined)
	relief.style.maskImage = "url(" + lip.toDataURL() + ")"
	ctx.clearRect(0, 0, lip.width, lip.height)
	for (const { path, small } of cuts) {
		grain.globalAlpha = material === "satin" ? 0.55 : 1
		grain.fill(path)
		const extra = small ? edge : 0
		const offset = (material === "satin" ? 0.6 : 0.88) + extra * 0.42
		ctx.save()
		ctx.translate(0, offset)
		ctx.fillStyle = "white"
		ctx.globalAlpha = (material === "satin" ? 0.24 : 0.36) + extra * 0.47
		ctx.fill(path)
		ctx.translate(0, -offset * 2)
		ctx.fillStyle = "black"
		ctx.globalAlpha = 0.19 + extra * 0.4
		ctx.fill(path)
		ctx.restore()
	}
	ctx.globalCompositeOperation = "destination-out"
	ctx.fill(combined)
}
