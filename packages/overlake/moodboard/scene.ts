import { grainImage } from "../src/grain.ts"
import type { Daypart, SkyCondition, SkyPaletteName } from "../src/sky.ts"
import { skyPalette } from "../src/sky.ts"
import type { SkyPainter } from "../src/sky-shader.ts"
import { paintSky } from "../src/sky-shader.ts"
import { mix } from "./color.ts"
import type { FirOptions } from "./fir-shape.ts"
import { firPath } from "./firs.ts"
import type { Opening, Point, Size } from "./geometry.ts"
import { glass, intersect, toPath } from "./geometry.ts"
import type { Family } from "./sigils.ts"
import { firMask, seedOf, sigilMask } from "./sigils.ts"
import type { Box, Land, TopoOptions } from "./topo.ts"
import { drawLand, surveyLand } from "./topo.ts"

export const GRAINS = [`both`, `ground`, `sky`, `none`] as const
export type Grain = (typeof GRAINS)[number]

/** How far the sky stands from the ground: overlake's washes, or deeper. */
export const DEPTHS = [`quiet`, `deep`, `tile`] as const
export type Depth = (typeof DEPTHS)[number]

/** Everything that can be turned on a card while looking at it. */
export type Settings = {
	text?: string
	seed: number
	grain: Grain
	condition: SkyCondition
	daypart: Daypart
	depth: Depth
	knobs: Record<string, number>
}

export type Knob = {
	label: string
	min: number
	max: number
	step: number
	value: number
}

export type View = Size & { k: (name: string) => number; seed: number }

export type Firs = FirOptions & {
	on: `ground` | `sky`
	/** How far from the ground color toward the ink, or `ground` for none. */
	tone: number
	/** How far the stand slides as the pointer crosses the screen. */
	drift?: number | undefined
	/** Turn the stand upside down about its base line, as in still water. */
	mirror?: boolean | undefined
}

export type Card = {
	sketch?: (settings: Settings) => HTMLElement
	mount?: (initial: Settings, parent: HTMLElement) => Scene
	/** The sample shows every sky, so weather and time are not for turning. */
	fixed?: boolean
	id: string
	suit: string
	title: string
	/** What to judge, in a sentence. */
	look: string
	start: Omit<Settings, `knobs`>
	knobs?: Record<string, Knob>
	openings?: (view: View) => Opening[]
	/** A flat patch of light the window throws on the ground. */
	light?: (view: View) => Opening[]
	topo?: (view: View) => TopoOptions & {
		on: `both` | `ground` | `sky`
		/** Share of the ink in the line, over the ground. */
		ink: number
		/** Raise the land under the pointer. */
		hill?: boolean
	}
	firs?: (view: View) => Firs[]
	/**
	 * The size of one tile of grain in pixels. A knob named `grain` sets how
	 * strong it is.
	 */
	grainSize?: number
	/** The sigils come and go, over and over. */
	arrives?: boolean
	/** Content under the sky, and content over it. */
	under?: string
	over?: string
}

export function knobValue(
	card: Card,
	settings: Settings,
	name: string,
): number {
	return settings.knobs[name] ?? card.knobs?.[name]?.value ?? 0
}

export function openingsOf(
	card: Card,
	settings: Settings,
	size: Size,
): Opening[] {
	return card.openings?.(viewOf(card, settings, size)) ?? []
}

function viewOf(card: Card, settings: Settings, size: Size): View {
	return {
		...size,
		seed: settings.seed,
		k: (name) => knobValue(card, settings, name),
	}
}

export type Scene = {
	element: HTMLElement
	update: (settings: Settings) => void
	cover?: (hidden: boolean) => void
	/** Shows the library as it is now, while the key is held. */
	compare?: (on: boolean) => void
	/** What is shown while the key is held, where it is not the library as it is now. */
	held?: string
	/** Gives the keys to the sample, or takes them back for the deck. */
	give?: (on: boolean) => void
	/** Hears what the sample measures of itself, whenever that changes. */
	watch?: (listener: (reading: string) => void) => void
	dispose: () => void
}

function layer<Tag extends keyof HTMLElementTagNameMap>(
	tag: Tag,
	name: string,
	parent: HTMLElement,
): HTMLElementTagNameMap[Tag] {
	const element = document.createElement(tag)
	element.className = name
	parent.append(element)
	return element
}

function trace(ctx: CanvasRenderingContext2D, points: Point[]): void {
	ctx.beginPath()
	points.forEach(([x, y], i) => {
		if (i === 0) ctx.moveTo(x, y)
		else ctx.lineTo(x, y)
	})
	ctx.closePath()
}

/** One sample, filling `parent`. */
export function mountScene(
	card: Card,
	initial: Settings,
	parent: HTMLElement,
): Scene {
	if (card.mount) return card.mount(initial, parent)
	const screen = layer(`div`, `screen`, parent)
	screen.dataset[`card`] = card.id
	const groundCanvas = layer(`canvas`, `fill`, screen)
	const groundGrain = layer(`div`, `fill grain grain-ground`, screen)
	const under = layer(`div`, `fill content`, screen)
	under.innerHTML = card.under ?? ``
	const skylight = layer(`div`, `fill skylight`, screen)
	const skyCanvas = layer(`canvas`, `far`, skylight)
	const nearCanvas = layer(`canvas`, `fill`, skylight)
	const skyGrain = layer(`div`, `fill grain grain-sky`, skylight)
	const over = layer(`div`, `fill content`, screen)
	over.innerHTML = card.over ?? ``

	for (const [i, grain] of [groundGrain, skyGrain].entries()) {
		grain.style.backgroundImage = grainImage()
		grain.style.backgroundSize = `${card.grainSize ?? 1024}px`
		grain.style.backgroundPosition = `${i * 37 + 13}% ${i * 53 + 7}%`
	}

	const still = matchMedia(`(prefers-reduced-motion: reduce)`).matches
	let settings = initial
	let painter: SkyPainter | undefined
	let size: Size = { w: 1, h: 1 }
	let land: Land | undefined
	let stands: { firs: Firs; path: Path2D }[] = []
	let dirty = true
	let clip = ``
	let frame = 0
	const aim = { x: 0.5, y: 0.5, rise: 0 }
	const at = { x: 0.5, y: 0.5, rise: 0 }
	const signs = [
		...screen.querySelectorAll<HTMLElement>(`[data-sigil], [data-fir]`),
	]
	const windows = [...screen.querySelectorAll<HTMLElement>(`[data-window]`)]
	const hasSky = card.openings !== undefined || windows.length > 0
	skylight.hidden = !hasSky

	let paper = { page: `#000000`, ink: `#ffffff`, tile: `#888888` }

	const tone = () => {
		const name: SkyPaletteName = skyPalette(
			settings.condition,
			settings.daypart,
		)
		screen.dataset[`palette`] = name
		screen.dataset[`depth`] = settings.depth
		screen.dataset[`grain`] = settings.grain
		for (const name of Object.keys(card.knobs ?? {})) {
			screen.style.setProperty(
				`--k-${name}`,
				String(knobValue(card, settings, name)),
			)
		}
		screen.style.setProperty(
			`--strength`,
			String(knobValue(card, settings, `grain`) || 1),
		)
		const style = getComputedStyle(screen)
		const read = (token: string) => style.getPropertyValue(token).trim()
		const page = read(`--bg-color`)
		const ink = read(`--fg-color`)
		const tile = read(`--color-tile`)
		paper = { page, ink, tile }
		const dark = settings.daypart === `dusk` || settings.daypart === `night`
		const ramps: Record<Depth, string[]> = {
			quiet: [],
			deep: dark
				? [
						mix(page, `#000000`, 0.35),
						mix(page, tile, 0.3),
						mix(page, tile, 0.65),
						mix(tile, ink, 0.08),
					]
				: [
						mix(page, `#ffffff`, 0.25),
						mix(page, tile, 0.3),
						mix(page, tile, 0.65),
						tile,
					],
			tile: dark
				? [
						mix(tile, `#000000`, 0.45),
						mix(tile, `#000000`, 0.28),
						mix(tile, `#000000`, 0.1),
						mix(tile, `#ffffff`, 0.06),
					]
				: [
						mix(tile, `#ffffff`, 0.16),
						tile,
						mix(tile, `#000000`, 0.1),
						mix(tile, `#000000`, 0.24),
					],
		}
		const tokens = [`--bg-sky`, `--bg-wash-1`, `--bg-wash-2`, `--bg-wash-3`]
		tokens.forEach((token, i) => {
			const color = ramps[settings.depth][i]
			if (color) skylight.style.setProperty(token, color)
			else skylight.style.removeProperty(token)
		})
		screen.style.setProperty(
			`--sky-ink`,
			settings.depth === `tile` ? read(`--color-on-tile`) : ink,
		)
	}

	/**
	 * Cuts every sigil and fir on the screen, as the knobs have them. A named
	 * one is always the same; the rest follow the card's seed.
	 */
	const stamp = (arrived = 1) => {
		const knob = (name: string, own: string | undefined) =>
			card.knobs?.[name]
				? knobValue(card, settings, name)
				: own === undefined
					? undefined
					: Number(own)
		signs.forEach((sign, index) => {
			const { sigil, fir, family, cells, ink, seed, turned } = sign.dataset
			const own =
				(sigil ? seedOf(sigil) : Number(seed ?? index)) + settings.seed * 101
			sign.style.setProperty(
				`--sign`,
				fir === undefined
					? sigilMask(
							{
								seed: own,
								family: family as Family | undefined,
								cells: knob(`cells`, cells),
								ink: knob(`ink`, ink),
								turned: turned !== undefined,
								arrived: Math.round(arrived * 24) / 24,
							},
							sign.dataset[`look`] === `cut`,
						)
					: firMask(
							own,
							knob(`cells`, cells) ?? 60,
							knob(`boughs`, undefined) ?? 1,
						),
			)
		})
	}

	const survey = () => {
		const bounds = screen.getBoundingClientRect()
		const view = viewOf(card, settings, size)
		const topo = card.topo?.(view)
		const clear: Box[] = [...screen.querySelectorAll(`[data-clear]`)].map(
			(element) => {
				// What the type fills, rather than the box it was given.
				const range = document.createRange()
				range.selectNodeContents(element)
				const { left, top, right, bottom } = range.getBoundingClientRect()
				return {
					left: left - bounds.left,
					top: top - bounds.top,
					right: right - bounds.left,
					bottom: bottom - bounds.top,
				}
			},
		)
		land = topo ? surveyLand(size.w, size.h, topo, clear) : undefined
		stands = (card.firs?.(view) ?? []).map((firs) => ({
			firs,
			path: firPath(firs),
		}))
	}

	const context = (canvas: HTMLCanvasElement) => {
		const ratio = Math.min(2, devicePixelRatio || 1)
		const width = Math.round(size.w * ratio)
		const height = Math.round(size.h * ratio)
		if (canvas.width !== width || canvas.height !== height) {
			canvas.width = width
			canvas.height = height
		}
		const ctx = canvas.getContext(`2d`) as CanvasRenderingContext2D
		ctx.setTransform(ratio, 0, 0, ratio, 0, 0)
		ctx.clearRect(0, 0, size.w, size.h)
		return ctx
	}

	/** The corners of something on a slanted plane, which is also what scrolls. */
	const onPlane = (
		element: HTMLElement,
		plane: HTMLElement,
		bounds: DOMRect,
	): Point[] => {
		const matrix = new DOMMatrix(getComputedStyle(plane).transform)
		const parent = (plane.offsetParent as HTMLElement).getBoundingClientRect()
		let x = element === plane ? 0 : -plane.scrollLeft
		let y = element === plane ? 0 : -plane.scrollTop
		for (
			let at: HTMLElement | null = element;
			at && at !== plane;
			at = at.offsetParent as HTMLElement | null
		) {
			x += at.offsetLeft
			y += at.offsetTop
		}
		const { offsetWidth: w, offsetHeight: h } = element
		return [
			[x, y],
			[x + w, y],
			[x + w, y + h],
			[x, y + h],
		].map(([px, py]): Point => {
			const p = matrix.transformPoint(new DOMPoint(px, py))
			return [
				p.x + parent.left - bounds.left + plane.offsetLeft,
				p.y + parent.top - bounds.top + plane.offsetTop,
			]
		})
	}

	/** The windows in the page itself, wherever they have scrolled to. */
	const pageWindows = (): Opening[] => {
		const bounds = screen.getBoundingClientRect()
		return windows.flatMap((element) => {
			const plane = element.closest<HTMLElement>(`[data-plane]`)
			if (plane) {
				// Only as much of it as has not scrolled off the plane.
				const points = intersect(
					onPlane(element, plane, bounds),
					onPlane(plane, plane, bounds),
				)
				return points.length > 2 ? [{ points }] : []
			}
			const box = element.getBoundingClientRect()
			const l = box.left - bounds.left
			const t = box.top - bounds.top
			const r = l + box.width
			const b = t + box.height
			if (r < 0 || b < 0 || l > size.w || t > size.h) return []
			const lean = Number(element.dataset[`lean`] ?? 0) * box.height
			const well = element.dataset[`well`]?.split(` `).map(Number)
			return [
				{
					points: [
						[l + lean, t],
						[r, t],
						[r - lean, b],
						[l, b],
					] as Point[],
					well: well ? ([well[0] ?? 0, well[1] ?? 0] as Point) : undefined,
				},
			]
		})
	}

	const drawWalls = (ctx: CanvasRenderingContext2D, openings: Opening[]) => {
		const { page, ink } = paper
		for (const { points, well } of openings) {
			if (!well) continue
			points.forEach((a, i) => {
				const b = points[(i + 1) % points.length] as Point
				const quad: Point[] = [
					a,
					b,
					[b[0] + well[0], b[1] + well[1]],
					[a[0] + well[0], a[1] + well[1]],
				]
				const faces = (b[0] - a[0]) * well[1] - (b[1] - a[1]) * well[0] > 0
				if (!faces) return
				const level = Math.abs(b[0] - a[0]) > Math.abs(b[1] - a[1])
				ctx.save()
				trace(ctx, points)
				ctx.clip()
				trace(ctx, intersect(quad, points))
				ctx.fillStyle = mix(page, ink, level ? 0.2 : 0.11)
				ctx.fill()
				ctx.restore()
			})
		}
	}

	const draw = (openings: Opening[]) => {
		const { page, ink, tile } = paper
		const view = viewOf(card, settings, size)
		const topo = card.topo?.(view)
		const ground = context(groundCanvas)
		const near = context(nearCanvas)
		const hill = {
			x: at.x * size.w,
			y: at.y * size.h,
			rise: topo?.hill ? at.rise * 0.34 : 0,
			radius: size.h * 0.14,
		}
		if (topo && land) {
			const tints = [page, mix(page, ink, topo.ink)] as const
			if (topo.on !== `sky`) drawLand(ground, land, tints[1], tints, hill)
			if (topo.on !== `ground`) {
				const line =
					settings.depth === `tile`
						? mix(tile, `#ffffff`, 0.42)
						: mix(page, ink, 0.42)
				drawLand(near, land, line, [page, line], hill)
			}
		}
		for (const { points } of card.light?.(view) ?? []) {
			trace(ground, points)
			ground.fillStyle = mix(page, tile, 0.16)
			ground.fill()
		}
		drawWalls(ground, openings)
		for (const { firs, path } of stands) {
			const ctx = firs.on === `sky` ? near : ground
			ctx.save()
			ctx.translate((0.5 - at.x) * (firs.drift ?? 0), 0)
			if (firs.mirror) {
				ctx.translate(0, firs.base * 2)
				ctx.scale(1, -1)
			}
			ctx.fillStyle = mix(page, ink, firs.tone)
			ctx.fill(path)
			ctx.restore()
		}
	}

	const shown = performance.now()
	let arrived = 1
	const tick = () => {
		frame = requestAnimationFrame(tick)
		if (card.arrives && !still) {
			// In, a rest, out, and again.
			const beat = ((performance.now() - shown) / 1000) % 5
			const next = Math.min(1, beat / 1.1, Math.max(0, (4.6 - beat) / 0.7))
			if (Math.round(next * 24) !== Math.round(arrived * 24)) stamp(next)
			arrived = next
		}
		const ease = still ? 1 : 0.14
		const before = at.x + at.y * 7 + at.rise * 31
		at.x += (aim.x - at.x) * ease
		at.y += (aim.y - at.y) * ease
		at.rise += (aim.rise - at.rise) * ease * 0.6
		const moving = Math.abs(at.x + at.y * 7 + at.rise * 31 - before) > 0.0006
		const openings = [
			...openingsOf(card, settings, size),
			...(windows.length ? pageWindows() : []),
		]
		// The grain is on the glass, so it goes where the windows go.
		const pane = openings[0]?.points[0]
		if (windows.length && pane) {
			skyGrain.style.backgroundPosition = `${pane[0].toFixed(1)}px ${pane[1].toFixed(1)}px`
		}
		const path = toPath(openings.map(glass))
		const next = path ? `path("${path}")` : `inset(50%)`
		const clipped = next !== clip
		if (clipped) skylight.style.clipPath = clip = next
		// Far away, so it moves a little less than the window it is seen through.
		if (hasSky && moving) {
			skyCanvas.style.transform = `translate(${((at.x - 0.5) * 14).toFixed(2)}px, ${((at.y - 0.5) * 10).toFixed(2)}px)`
		}
		const follows =
			moving &&
			(card.topo !== undefined || stands.some(({ firs }) => firs.drift))
		const walls = clipped && openings.some(({ well }) => well)
		if (dirty || follows || walls) draw(openings)
		dirty = false
	}

	const measure = () => {
		stamp()
		size = { w: screen.clientWidth, h: screen.clientHeight }
		survey()
		dirty = true
	}
	const sizes = new ResizeObserver(measure)

	const point = (event: PointerEvent) => {
		const box = screen.getBoundingClientRect()
		aim.x = (event.clientX - box.left) / box.width
		aim.y = (event.clientY - box.top) / box.height
		aim.rise = 1
	}
	const leave = () => {
		aim.rise = 0
	}
	screen.addEventListener(`pointermove`, point)
	screen.addEventListener(`pointerleave`, leave)

	tone()
	measure()
	sizes.observe(screen)
	if (hasSky) {
		painter = paintSky(skyCanvas, {
			scene: () => ({
				condition: settings.condition,
				daypart: settings.daypart,
			}),
			ground: `--bg-sky`,
		})
	}
	tick()
	// The type settles once its font is in, and the land clears round it.
	void document.fonts.ready.then(measure)

	return {
		element: screen,
		update: (next) => {
			settings = next
			tone()
			measure()
		},
		dispose: () => {
			cancelAnimationFrame(frame)
			sizes.disconnect()
			painter?.stop()
			screen.remove()
		},
	}
}
