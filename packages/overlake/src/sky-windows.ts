import { skyHold } from "./sky-shader.ts"
import { animateSky } from "./weather/animate.ts"
import { skySceneAt } from "./weather/location.ts"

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
	tile: [["--color-on-sky-tile", 4.5]],
	type: [["--fg-color", 4.5]],
}

/** Glass with small text on it carries a little less grain. */
export function glassStrength(depth: SkyDepth = "quiet") {
	return depth === "quiet" || depth === "tile" ? 0.85 : 1
}

type Window = {
	canvas: HTMLCanvasElement
	depth: SkyDepth
	place?: string
	/** The sky it was last drawn under, and the size it was drawn at. */
	held?: string
}
type Source = {
	canvas: HTMLCanvasElement
	sky: ReturnType<typeof animateSky>
	generation: number
}
/** A part of a page whose skylights hold still, under one palette. */
type Pose = { scope: Element; group: Element; panes: Window[] }
const windows = new Set<Window>()
// Sibling tiles, bars and top-layer dialogs share the same simulation, even
// across depths. A separately themed subtree can own a different sky.
const sources = new Map<Element, Source>()
// Whatever holds still is drawn by one renderer, a palette at a time. Starting
// one takes long enough to be felt, so it stays for as long as any do.
let poser: Source | null = null
let posed: Element
let frame = 0
let still = false

export function savePower(value: boolean) {
	still = value
	for (const source of sources.values())
		if (source.sky) source.sky.lowPower = value
}

function start(scopeNow: () => Element) {
	const canvas = document.createElement("canvas")
	canvas.setAttribute("aria-hidden", "true")
	canvas.dataset.skySource = ""
	canvas.dataset.palette = scopeNow().getAttribute("data-palette") ?? ""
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
		scene: () => skySceneAt(scopeNow()),
		onDraw() {
			source.generation++
		},
	})
	return source
}

function drop(source: Source) {
	source.sky?.stop()
	if (source.sky)
		source.canvas
			.getContext("webgl2")
			?.getExtension("WEBGL_lose_context")
			?.loseContext()
	source.canvas.remove()
}

function stop(scope: Element) {
	const source = sources.get(scope)
	if (source) drop(source)
	sources.delete(scope)
}

function dropPoser() {
	if (poser) drop(poser)
	poser = null
}

const paletteOf = (scope: Element) => scope.getAttribute("data-palette") ?? ""

/** What it has to be drawn again for, while it holds still. */
const holding = ({ canvas }: Window, palette: string) =>
	[palette, canvas.clientWidth, canvas.clientHeight].join()

const holdFor = ({ canvas, depth }: Window) =>
	depth === "deep" ? null : skyHold(canvas, INKS[depth], depth === "tile")

/** Fills a window with a part of a sky, in pixels of the sky's own canvas. */
function fill(
	{ canvas }: Window,
	sky: HTMLCanvasElement,
	[x, y, width, height]: [x: number, y: number, width: number, height: number],
) {
	const w = Math.max(1, Math.round(width)),
		h = Math.max(1, Math.round(height))
	if (canvas.width !== w || canvas.height !== h) {
		canvas.width = w
		canvas.height = h
	}
	const ctx = canvas.getContext("2d")
	if (!ctx) return
	ctx.globalCompositeOperation = "copy"
	ctx.drawImage(sky, x, y, width, height, 0, 0, w, h)
}

/**
 * Draws one frame for all the windows of a part that holds still. They look
 * onto the middle of the sky, wherever the page is scrolled to, so what they
 * share is unbroken however they came into view.
 */
function pose({ scope, group, panes }: Pose) {
	posed = scope
	if (poser) poser.sky?.redraw()
	else {
		poser = start(() => posed)
		if (poser.sky) poser.sky.lowPower = true
	}
	const { canvas, sky } = poser
	const palette = paletteOf(scope)
	const whole = group.getBoundingClientRect()
	const fit = Math.min(1, innerWidth / whole.width, innerHeight / whole.height)
	const x = (canvas.width / innerWidth) * fit,
		y = (canvas.height / innerHeight) * fit
	const left = (canvas.width - whole.width * x) / 2,
		top = (canvas.height - whole.height * y) / 2
	for (const pane of panes) {
		pane.held = holding(pane, palette)
		delete pane.place
		if (!sky) continue
		sky.map(holdFor(pane))
		const r = pane.canvas.getBoundingClientRect()
		fill(pane, canvas, [
			left + (r.left - whole.left) * x,
			top + (r.top - whole.top) * y,
			r.width * x,
			r.height * y,
		])
	}
}

function copy() {
	frame = requestAnimationFrame(copy)
	const visible = new Map<Element, Map<SkyDepth, [Window, DOMRect][]>>()
	let waiting: Pose | undefined
	let anyHold = false
	for (const pane of windows) {
		const c = pane.canvas
		const group = c.closest("[data-sky-windows]")
		const holds = group?.getAttribute("data-sky-windows") === "still"
		anyHold ||= holds
		// One that holds still is drawn a little before it comes into view.
		const early = holds ? innerHeight / 2 : 0
		const r = c.getBoundingClientRect()
		if (
			!r.width ||
			!r.height ||
			r.bottom <= -early ||
			r.right <= 0 ||
			r.top >= innerHeight + early ||
			r.left >= innerWidth ||
			c.checkVisibility?.({ visibilityProperty: true }) === false
		)
			continue
		const scope = c.closest("[data-palette]") ?? document.documentElement
		if (group && holds) {
			if (pane.held === holding(pane, paletteOf(scope))) continue
			waiting ??= { scope, group, panes: [] }
			if (waiting.scope === scope && waiting.group === group)
				waiting.panes.push(pane)
			continue
		}
		let depths = visible.get(scope)
		if (!depths) {
			depths = new Map()
			visible.set(scope, depths)
		}
		const same = depths.get(pane.depth) ?? []
		same.push([pane, r])
		depths.set(pane.depth, same)
	}
	// One a frame, so that a page of them can be scrolled while they are drawn.
	if (waiting) pose(waiting)
	else if (!anyHold) dropPoser()
	for (const scope of sources.keys()) if (!visible.has(scope)) stop(scope)
	for (const [scope, depths] of visible) {
		let s = sources.get(scope)
		if (!s) {
			s = start(() => scope)
			if (s.sky) s.sky.lowPower = still
			sources.set(scope, s)
		}
		if (!s.sky) continue
		const palette = paletteOf(scope)
		if (s.canvas.dataset.palette !== palette) s.canvas.dataset.palette = palette
		if (!s.generation) continue
		const x = s.canvas.width / innerWidth,
			y = s.canvas.height / innerHeight
		for (const group of depths.values()) {
			const hold = holdFor(group[0]![0])
			const stamp = [s.generation, palette, JSON.stringify(hold), x, y].join()
			let prepared = false
			for (const [pane, r] of group) {
				const place = [stamp, r.left, r.top, r.width, r.height].join()
				if (pane.place === place) continue
				if (!prepared) {
					s.sky.map(hold)
					prepared = true
				}
				pane.place = place
				pane.held = holding(pane, palette)
				fill(pane, s.canvas, [r.left * x, r.top * y, r.width * x, r.height * y])
			}
		}
	}
}

export function openSkyWindow(
	canvas: HTMLCanvasElement,
	depth: SkyDepth = "quiet",
): () => void {
	const pane: Window = { canvas, depth }
	windows.add(pane)
	frame ||= requestAnimationFrame(copy)
	return () => {
		windows.delete(pane)
		if (!windows.size) {
			cancelAnimationFrame(frame)
			frame = 0
			for (const scope of sources.keys()) stop(scope)
			dropPoser()
		}
	}
}
