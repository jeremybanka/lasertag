import { skyHold } from "./sky-shader.ts"
import { animateSky } from "./weather/animate.ts"
import { skySceneAt } from "./weather/location.ts"
import { HAZE } from "./weather/paint.ts"

/**
 * What is on the glass. `deep` has nothing to read on it and shows the
 * weather as it is. The others hold its light so their text can be read.
 */
export type SkyDepth = "deep" | "quiet" | "tile" | "type"

const INKS: Record<
	Exclude<SkyDepth, "deep">,
	[token: string, ratio: number][]
> = {
	// Body text, and the softer second line under it.
	quiet: [
		["--fg-color", 7],
		["--fg-soft-2", 4.5],
	],
	tile: [["--color-on-tile", 4.5]],
	type: [["--fg-color", 4.5]],
}

/** Glass with small text on it carries a little less grain. */
export function glassStrength(depth: SkyDepth = "quiet") {
	return depth === "quiet" || depth === "tile" ? 0.85 : 1
}

type Window = { canvas: HTMLCanvasElement; depth: SkyDepth; place?: string }
type Source = {
	canvas: HTMLCanvasElement
	sky: ReturnType<typeof animateSky>
	generation: number
}
const windows = new Set<Window>()
// Sibling tiles, bars and top-layer dialogs share the same simulation, even
// across depths. A separately themed subtree can own a different sky.
const sources = new Map<Element, Source>()
let frame = 0
let still = false

export function savePower(value: boolean) {
	still = value
	for (const source of sources.values())
		if (source.sky) source.sky.lowPower = value
}

function start(scope: Element) {
	const canvas = document.createElement("canvas")
	canvas.setAttribute("aria-hidden", "true")
	canvas.dataset.skySource = ""
	canvas.dataset.palette = scope.getAttribute("data-palette") ?? ""
	Object.assign(canvas.style, {
		position: "fixed",
		inset: "0",
		width: "100vw",
		height: "100vh",
		visibility: "hidden",
		pointerEvents: "none",
	})
	document.body.append(canvas)
	const source: Source = { canvas, sky: null, generation: 0 }
	source.sky = animateSky(canvas, {
		preserve: true,
		scene: () => skySceneAt(scope),
		onDraw() {
			source.generation++
		},
	})
	if (source.sky) source.sky.lowPower = still
	sources.set(scope, source)
	return source
}

function stop(scope: Element) {
	const source = sources.get(scope)
	source?.sky?.stop()
	if (source?.sky)
		source.canvas
			.getContext("webgl2")
			?.getExtension("WEBGL_lose_context")
			?.loseContext()
	source?.canvas.remove()
	sources.delete(scope)
}

function copy() {
	frame = requestAnimationFrame(copy)
	const visible = new Map<Element, Map<SkyDepth, [Window, DOMRect][]>>()
	for (const pane of windows) {
		const c = pane.canvas
		const r = c.getBoundingClientRect()
		if (
			!r.width ||
			!r.height ||
			r.bottom <= 0 ||
			r.right <= 0 ||
			r.top >= innerHeight ||
			r.left >= innerWidth ||
			c.checkVisibility?.({ visibilityProperty: true }) === false
		)
			continue
		const scope = c.closest("[data-palette]") ?? document.documentElement
		let depths = visible.get(scope)
		if (!depths) {
			depths = new Map()
			visible.set(scope, depths)
		}
		const group = depths.get(pane.depth) ?? []
		group.push([pane, r])
		depths.set(pane.depth, group)
	}
	for (const scope of sources.keys()) if (!visible.has(scope)) stop(scope)
	for (const [scope, depths] of visible) {
		const s = sources.get(scope) ?? start(scope)
		if (!s.sky) continue
		const palette = scope.getAttribute("data-palette") ?? ""
		if (s.canvas.dataset.palette !== palette) s.canvas.dataset.palette = palette
		if (!s.generation) continue
		const x = s.canvas.width / innerWidth,
			y = s.canvas.height / innerHeight
		for (const [depth, group] of depths) {
			const hold =
				depth === "deep"
					? null
					: skyHold(group[0]![0].canvas, INKS[depth], depth === "tile")
			const stamp = [s.generation, palette, JSON.stringify(hold), x, y].join()
			let prepared = false
			for (const [pane, r] of group) {
				const place = [stamp, r.left, r.top, r.width, r.height].join()
				if (pane.place === place) continue
				if (!prepared) {
					s.sky.map(hold, hold ? HAZE.text : HAZE.open)
					prepared = true
				}
				pane.place = place
				const c = pane.canvas
				const w = Math.max(1, Math.round(r.width * x)),
					h = Math.max(1, Math.round(r.height * y))
				if (c.width !== w || c.height !== h) {
					c.width = w
					c.height = h
				}
				const ctx = c.getContext("2d")
				if (ctx) {
					ctx.globalCompositeOperation = "copy"
					ctx.drawImage(
						s.canvas,
						r.left * x,
						r.top * y,
						r.width * x,
						r.height * y,
						0,
						0,
						w,
						h,
					)
				}
			}
		}
	}
}

export function openSkyWindow(
	canvas: HTMLCanvasElement,
	depth: SkyDepth = "quiet",
): () => void {
	const pane = { canvas, depth }
	windows.add(pane)
	frame ||= requestAnimationFrame(copy)
	return () => {
		windows.delete(pane)
		if (!windows.size) {
			cancelAnimationFrame(frame)
			frame = 0
			for (const scope of sources.keys()) stop(scope)
		}
	}
}
