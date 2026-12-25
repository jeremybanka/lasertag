import { skyHold } from "./sky-shader.ts"
import type { SkyScene } from "./sky-shader.ts"
import type { Screen, StillView } from "./still-sky.ts"
import {
	drawStillGlass,
	drawStillSky,
	stillGlass,
	stillKey,
	stillView,
} from "./still-sky.ts"
import { animateSky } from "./weather/animate.ts"
import type { Hold } from "./weather/hold.ts"
import { skySceneAt } from "./weather/location.ts"
import { watchPlaces } from "./watch-places.ts"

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
	/** What it last drew, and where it was. */
	place?: string
	/**
	 * Where it was when its glass was cut, in CSS pixels. Surfaces near each
	 * other are cut from one pane, so the water runs on between them, and from
	 * then on each takes its own piece along, but for a slow `DRIFT`.
	 */
	seat?: readonly [x: number, y: number]
}
type Source = {
	canvas: HTMLCanvasElement
	sky: ReturnType<typeof animateSky>
	generation: number
	frosts: Map<SkyDepth, Frost>
}
/** The frost on a moving sky's glass, for inks that have settled. */
type Frost = {
	image: ImageBitmap | null
	asked: string
	inks: string
	since: number
}
/** One sky at one depth in one part of a page, as it is seen at low power. */
type Still = {
	/** What was asked for last, and the inks it was held for. */
	asked: string
	palette: string
	/** The styles it was asked for under. */
	styles: number
	view: StillView | null
	/** The sky before it, while one fades into the other. */
	was: StillView | null
	since: number
	/** When the page will have faded into its palette. */
	fades: number
	/** Goes up with each view, so that a skylight knows to draw it. */
	turn: number
}
type Placed = [pane: Window, rect: DOMRect]

const windows = new Set<Window>()
// Sibling tiles, bars and top-layer dialogs share the same simulation, even
// across depths. A separately themed subtree can own a different sky.
const sources = new Map<Element, Source>()
let stills = new WeakMap<Element, Map<SkyDepth, Still>>()
let frame = 0
let awakeUntil = 0
/** Without WebGL 2 no sky can move, so all of them are still. */
let unable = false
/** Goes up when the page's colors may have changed. */
let styles = 0
/** Where the page is watched from, for as long as it has a skylight. */
let lookout: Lookout | null = null

function start(scope: Element) {
	const canvas = document.createElement("canvas")
	canvas.setAttribute("aria-hidden", "true")
	canvas.dataset.skySource = ""
	canvas.dataset.palette = paletteOf(scope)
	Object.assign(canvas.style, {
		position: "fixed",
		inset: "0",
		width: "100vw",
		height: "100vh",
		visibility: "hidden",
		pointerEvents: "none",
	})
	document.body.append(canvas)
	const source: Source = {
		canvas,
		sky: null,
		generation: 0,
		frosts: new Map(),
	}
	source.sky = animateSky(canvas, {
		preserve: true,
		apart: true,
		scene: () => skySceneAt(scope),
		onDraw() {
			source.generation++
		},
	})
	return source
}

function stop(scope: Element) {
	const source = sources.get(scope)
	if (source) {
		source.sky?.stop()
		if (source.sky)
			source.canvas
				.getContext("webgl2")
				?.getExtension("WEBGL_lose_context")
				?.loseContext()
		source.canvas.remove()
	}
	sources.delete(scope)
}

const paletteOf = (scope: Element) => scope.getAttribute("data-palette") ?? ""

const holdOf = (element: Element, depth: SkyDepth): Hold | null =>
	depth === "deep" ? null : skyHold(element, INKS[depth], depth === "tile")

/** Makes a canvas this many pixels large, and gives what draws on it. */
function ready(canvas: HTMLCanvasElement, width: number, height: number) {
	const w = Math.max(1, Math.round(width)),
		h = Math.max(1, Math.round(height))
	if (canvas.width !== w || canvas.height !== h) {
		canvas.width = w
		canvas.height = h
	}
	return canvas.getContext("2d")
}

/**
 * A page tells of most of what moves a skylight. What it does not tell of, a
 * row put in above or a drag that script draws, is seen by `watchPlaces`.
 */
type Lookout = {
	screen: () => Screen
	/** The colors a palette has when they are not on their way to them. */
	settled: (palette: string) => Element
	rest: (panes: Iterable<Window>) => void
	stop: () => void
}

function look(): Lookout {
	const events = new AbortController()
	const { signal } = events
	const listen = { signal, passive: true, capture: true }
	const restyle = () => {
		styles++
		wake()
	}
	for (const event of [
		"scroll",
		"resize",
		"wheel",
		"pointerdown",
		"keydown",
		"animationstart",
		"transitionrun",
	])
		addEventListener(event, wake, listen)
	addEventListener("transitionend", restyle, listen)
	addEventListener(
		"pointermove",
		({ buttons }) => {
			if (buttons) wake()
		},
		listen,
	)
	const schemes = [
		matchMedia("(prefers-color-scheme: light)"),
		matchMedia("(prefers-reduced-motion: reduce)"),
	]
	for (const scheme of schemes)
		scheme.addEventListener("change", restyle, { signal })
	const attributes = new MutationObserver(restyle)
	attributes.observe(document, {
		attributeFilter: ["data-palette", "data-sky-windows", "data-grain"],
		subtree: true,
	})

	// As large as the screen is with the browser's own bars away, so that the
	// sky stays where it is as they come and go.
	const measure = document.createElement("sky-measure")
	measure.setAttribute("aria-hidden", "true")
	Object.assign(measure.style, {
		position: "fixed",
		inset: "0 auto auto 0",
		width: "100lvw",
		height: "100lvh",
		visibility: "hidden",
		pointerEvents: "none",
	})
	const sample = document.createElement("i")
	measure.append(sample)
	document.body.append(measure)
	let screen: Screen = { width: innerWidth, height: innerHeight }
	const size = () => {
		screen = {
			width: measure.clientWidth || innerWidth,
			height: measure.clientHeight || innerHeight,
		}
		wake()
	}
	const sizes = new ResizeObserver(size)
	sizes.observe(measure)
	size()
	const places = watchPlaces(wake)
	return {
		screen: () => screen,
		settled(palette) {
			// A new element has its colors at once. One that had others fades.
			const next = document.createElement("i")
			next.dataset.palette = palette
			measure.replaceChildren(next)
			return next
		},
		rest(panes) {
			places.watch([...panes].map(({ canvas }) => canvas))
		},
		stop() {
			events.abort()
			attributes.disconnect()
			sizes.disconnect()
			places.stop()
			measure.remove()
		},
	}
}

/** How long to keep looking after the last thing that moved. */
const LINGER = 250

function wake() {
	awakeUntil = performance.now() + LINGER
	if (windows.size) frame ||= requestAnimationFrame(tick)
}

/** How long a palette takes to fade into the next, in milliseconds. */
function fadeOf(scope: Element): number {
	if (matchMedia("(prefers-reduced-motion: reduce)").matches) return 0
	const value = getComputedStyle(scope).getPropertyValue("--duration-sky")
	const time = Number.parseFloat(value) || 0
	return value.trim().endsWith("ms") ? time : time * 1000
}

/** The still sky for a pane, asked for if its page has changed since. */
function stillFor(scope: Element, pane: Window, screen: Screen): Still {
	const depths = stills.get(scope) ?? new Map<SkyDepth, Still>()
	stills.set(scope, depths)
	let still = depths.get(pane.depth)
	if (!still) {
		still = {
			asked: "",
			palette: "",
			styles: -1,
			view: null,
			was: null,
			since: 0,
			fades: 0,
			turn: 0,
		}
		depths.set(pane.depth, still)
	}
	const scene = skySceneAt(scope)
	const key = stillKey(scene, screen)
	const palette = paletteOf(scope)
	if (still.styles === styles && still.asked.startsWith(`${key} `)) return still
	const turned = still.palette !== palette
	// While the page is still fading, its colors are not yet those to hold for:
	// a sky held for ink that is halfway from dark to light is all but black.
	const now = performance.now()
	const fading = still.was !== null || now < still.fades
	if (!turned && fading && still.asked.startsWith(`${key} `)) return still
	if (turned) {
		// A page may be fading already when its first skylight opens. Look again
		// after, for colors that it has in place of the palette's.
		const fade = fadeOf(scope)
		still.fades = now + fade
		setTimeout(() => {
			still.styles = -1
			wake()
		}, fade + 50)
	}
	const hold = holdOf(
		turned && palette ? lookout!.settled(palette) : pane.canvas,
		pane.depth,
	)
	still.styles = styles
	still.palette = palette
	const asked = `${key} ${JSON.stringify(hold)}`
	if (asked === still.asked) return still
	still.asked = asked
	void stillView(scene, hold, screen).then(
		(view) => {
			// Another may have been asked for since.
			if (still.asked !== asked) return
			still.was = turned && fadeOf(scope) ? still.view : null
			still.since = performance.now()
			still.view = view
			still.turn++
			wake()
		},
		// The surface keeps the plain color it has under the sky.
		() => {},
	)
	return still
}

/** Draws every still skylight that has moved, and says if any did. */
function drawStills(panes: [Element, Window, DOMRect][], now: number) {
	const screen = lookout!.screen()
	let moved = false
	for (const [scope, pane, r] of panes) {
		const still = stillFor(scope, pane, screen)
		const { view, was } = still
		if (!view) continue
		const { canvas } = pane
		const [width, height] = [canvas.clientWidth, canvas.clientHeight]
		const along = was ? Math.min(1, (now - still.since) / fadeOf(scope)) : 1
		const place = [
			still.turn,
			along,
			r.left,
			r.top,
			r.width,
			r.height,
			width,
			height,
			screen.width,
			screen.height,
			devicePixelRatio,
		].join()
		if (pane.place === place) continue
		moved = true
		pane.place = place
		pane.seat ??= seatAt(r)
		const density = Math.min(devicePixelRatio, 2)
		const context = ready(canvas, width * density, height * density)
		if (!context) continue
		// Ease in and out, as the page's own colors do.
		const share = along * along * (3 - 2 * along)
		for (const [{ sky, glass }, alpha] of [
			...(was && along < 1 ? [[was, 1] as const] : []),
			[view, was ? share : 1] as const,
		]) {
			context.globalAlpha = alpha
			drawStillSky(context, sky, screen, r)
			if (glass) drawStillGlass(context, glass, drifted(pane.seat, r), density)
		}
		context.globalAlpha = 1
	}
	for (const [scope, { depth }] of panes) {
		const still = stills.get(scope)?.get(depth)
		if (still?.was && now - still.since >= fadeOf(scope)) {
			still.was = null
			// The colors have settled. Hold the sky for them, if they are others.
			still.styles = -1
			moved = true
		}
	}
	return moved
}

const seatAt = ({ left, top }: DOMRect) =>
	[Math.max(0, left), Math.max(0, top)] as const

/**
 * How far the glass falls behind its surface, as a share of the way that the
 * surface goes. The sky falls behind by all of it, for it is far away. The
 * glass is only just behind, so its water and frost slide slowly.
 */
const DRIFT = 0.08

/** Where a skylight's piece of the endless pane is by now. */
const drifted = (
	[x, y]: readonly [x: number, y: number],
	{ left, top }: DOMRect,
) => [x + (left - x) * DRIFT, y + (top - y) * DRIFT] as const

/**
 * Where a piece of this length is cut from a pane that ends. It is cut far
 * enough from the ends to stay whole as it drifts, from where the surface
 * comes onto the screen to where it leaves. One that is almost as long as the
 * pane has less room, and drifts less.
 */
function cut(seat: number, at: number, length: number, whole: number): number {
	const room = whole - length
	if (room <= 0) return 0
	const drift = Math.min(DRIFT, room / (whole + length))
	const from = Math.max(
		drift * length,
		Math.min((seat % whole) * (1 - drift), room - drift * whole),
	)
	return Math.max(0, Math.min(from + at * drift, room))
}

/** Lays the moving water over a skylight, from its own piece of the pane. */
function layWater(
	pane: Window,
	at: DOMRect,
	{ canvas }: Source,
	x: number,
	y: number,
) {
	const context = pane.canvas.getContext("2d")
	if (!context || !pane.seat) return
	const { clientWidth: width, clientHeight: height } = pane.canvas
	const across = pane.canvas.width / width,
		down = pane.canvas.height / height
	const left = cut(pane.seat[0], at.left, width, innerWidth),
		top = cut(pane.seat[1], at.top, height, innerHeight)
	// One that is larger than the pane has it again, below or beside.
	for (let v = 0; v < height; v += innerHeight) {
		for (let u = 0; u < width; u += innerWidth) {
			const w = Math.min(innerWidth, width - u),
				h = Math.min(innerHeight, height - v)
			context.drawImage(
				canvas,
				left * x,
				top * y,
				w * x,
				h * y,
				u * across,
				v * down,
				w * across,
				h * down,
			)
		}
	}
}

/** How long the inks must be the same before frost is held for them. */
const SETTLED = 120

/** The frost for a scene, once it is here. It is the same as at low power. */
function frostFor(
	{ frosts }: Source,
	scene: SkyScene,
	depth: SkyDepth,
	hold: Hold | null,
	now: number,
): ImageBitmap | null {
	if (scene.condition !== "snow") {
		frosts.clear()
		return null
	}
	const inks = scene.daypart + JSON.stringify(hold)
	const frost = frosts.get(depth) ?? {
		image: null,
		asked: "",
		inks,
		// The first can be asked for at once.
		since: -SETTLED,
	}
	frosts.set(depth, frost)
	if (frost.inks !== inks) {
		frost.inks = inks
		frost.since = now
	}
	if (frost.asked !== inks && now - frost.since >= SETTLED) {
		frost.asked = inks
		void stillGlass(scene, hold).then(
			(image) => {
				if (frost.asked === inks) frost.image = image
			},
			() => {},
		)
	}
	return frost.image
}

function drawMoving(
	moving: Map<Element, Map<SkyDepth, Placed[]>>,
	now: number,
) {
	for (const scope of sources.keys()) if (!moving.has(scope)) stop(scope)
	for (const [scope, depths] of moving) {
		let s = sources.get(scope)
		if (!s) {
			s = start(scope)
			sources.set(scope, s)
		}
		const { sky, canvas } = s
		if (!sky) {
			unable = true
			continue
		}
		const palette = paletteOf(scope)
		if (canvas.dataset.palette !== palette) canvas.dataset.palette = palette
		if (!s.generation) continue
		const x = canvas.width / innerWidth,
			y = canvas.height / innerHeight
		for (const [depth, group] of depths) {
			const hold = holdOf(group[0]![0].canvas, depth)
			const frost = frostFor(s, skySceneAt(scope), depth, hold, now)
			const stamp = [
				s.generation,
				palette,
				JSON.stringify(hold),
				x,
				y,
				frost?.width,
				s.frosts.get(depth)?.asked,
			].join()
			const moved = group.filter(([pane, r]) => {
				const place = [stamp, r.left, r.top, r.width, r.height].join()
				if (pane.place === place) return false
				pane.place = place
				pane.seat ??= seatAt(r)
				return true
			})
			if (!moved.length) continue
			sky.map(hold, "sky")
			for (const [pane, r] of moved) {
				const context = ready(pane.canvas, r.width * x, r.height * y)
				if (!context) continue
				const { width, height } = pane.canvas
				context.globalCompositeOperation = "copy"
				context.drawImage(
					canvas,
					r.left * x,
					r.top * y,
					r.width * x,
					r.height * y,
					0,
					0,
					width,
					height,
				)
				context.globalCompositeOperation = "source-over"
				if (frost)
					drawStillGlass(
						context,
						frost,
						drifted(pane.seat!, r),
						width / pane.canvas.clientWidth,
					)
			}
			if (!sky.glazed) continue
			sky.map(hold, "glass")
			for (const [pane, r] of moved) layWater(pane, r, s, x, y)
		}
	}
}

/** Low power, asked for near this skylight or by the person's own settings. */
function holdsStill(canvas: HTMLCanvasElement, reduced: boolean): boolean {
	return (
		unable ||
		reduced ||
		canvas.closest("[data-sky-windows]")?.getAttribute("data-sky-windows") ===
			"still"
	)
}

function tick(now: number) {
	frame = 0
	const moving = new Map<Element, Map<SkyDepth, Placed[]>>()
	const holding: [Element, Window, DOMRect][] = []
	const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
	for (const pane of windows) {
		const c = pane.canvas
		const still = holdsStill(c, reduced)
		// One that holds still is drawn a little before it comes into view.
		const early = still ? innerHeight / 2 : 0
		const r = c.getBoundingClientRect()
		if (
			!r.width ||
			!r.height ||
			r.bottom <= -early ||
			r.right <= -early ||
			r.top >= innerHeight + early ||
			r.left >= innerWidth + early
		)
			continue
		const scope = c.closest("[data-palette]") ?? document.documentElement
		if (still) {
			holding.push([scope, pane, r])
			continue
		}
		if (c.checkVisibility?.({ visibilityProperty: true }) === false) continue
		const depths = moving.get(scope) ?? new Map<SkyDepth, Placed[]>()
		moving.set(scope, depths)
		const same = depths.get(pane.depth) ?? []
		same.push([pane, r])
		depths.set(pane.depth, same)
	}
	drawMoving(moving, now)
	if (holding.length && drawStills(holding, now)) wake()
	// A sky that moves needs every frame. A still one needs none, once the page
	// under it has come to rest.
	if (moving.size || performance.now() < awakeUntil)
		frame ||= requestAnimationFrame(tick)
	else lookout?.rest(windows)
}

export function openSkyWindow(
	canvas: HTMLCanvasElement,
	depth: SkyDepth = "quiet",
): () => void {
	const pane: Window = { canvas, depth }
	windows.add(pane)
	lookout ??= look()
	wake()
	return () => {
		windows.delete(pane)
		if (!windows.size) {
			cancelAnimationFrame(frame)
			frame = 0
			for (const scope of sources.keys()) stop(scope)
			stills = new WeakMap()
			lookout?.stop()
			lookout = null
		}
	}
}
