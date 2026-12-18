import { skyPalette } from "../../../src/sky.ts"
import type { Settings } from "../../scene.ts"
import type { Study } from "./cards.ts"
import { branches, sign } from "./glass.ts"

// Keep the overview static. Show the actual cuts without mounting 16 skies.
export function sketch(card: Study, settings: Settings) {
	const {
		layout,
		strip: [left, width],
		fir,
		finish,
	} = card
	const palette = skyPalette(settings.condition, settings.daypart)
	const icon = (id: string, size: number, style: string) =>
		`<svg aria-hidden="true" viewBox="0 0 60 60" style="width:${size}%;${style}"><path d="${sign(id, 60, card.cells, card.ink)}"/></svg>`
	const clock = layout === "clock"
	const mark = clock ? "2026-12-15" : "sheet-6"
	const large = clock || layout === "match"
	const at = left * 100 + width * 50
	const ink = large ? "" : `<i class="lines"></i>`
	const count = layout === "pins" ? 3 : 1
	const signs = fir
		? ""
		: large
			? icon(
					mark,
					28,
					`left:${at - 14}%;top:25%;opacity:${finish === "clear" ? 0.18 : 0.63};color:${finish === "frost" ? "white" : "#151621"}`,
				)
			: Array.from({ length: count }, (_, i) =>
					icon(
						layout === "people" ? "wren-o" : "sheet-14-" + "cba"[i],
						8,
						`left:${layout === "people" ? 61 : (left + width) * 100 - 10 - i * 9}%;bottom:7%;`,
					),
				).join("")
	const mini = document.createElement("div")
	mini.dataset.palette = palette
	mini.className = "mini"
	mini.innerHTML = `<i class="band" style="left:${left * 100}%;width:${width * 100}%"></i>${ink}${signs}`
	if (fir) {
		const tree = document.createElement("canvas")
		tree.width = 120
		tree.height = 200
		tree.style.left = (fir === "margin" ? left + width : left) * 100 + "%"
		tree.style.width = (fir === "margin" ? 1 - left - width : width) * 100 + "%"
		const ctx = tree.getContext("2d")!
		ctx.fillStyle = "rgb(16 18 25 / 44%)"
		ctx.fill(branches(fir, 120, 200, settings.seed, 0.92))
		mini.append(tree)
	}
	return mini
}
