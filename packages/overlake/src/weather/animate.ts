import { skySceneAt } from "./location.ts"
import type { SkyScene } from "../sky-shader.ts"
import type { SkyPart, SkyTone } from "./paint.ts"
import { DEFAULT_SCALE, paint } from "./paint.ts"

/** Longer than this for a display frame, and the page under the sky can feel it. */
const SLOW = 60

/**
 * How long to leave the page alone after a frame of sky, given what the last
 * three cost it. Nothing on a machine that keeps up, and nothing for a single
 * hitch. Where every frame is slow, as without a graphics card, the sky takes
 * a fifth of the time and leaves the rest to the page.
 */
export function restAfter(costs: readonly number[]): number {
	const cost = costs.length < 3 ? 0 : Math.min(...costs.slice(-3))
	return cost > SLOW ? Math.min(1000, cost * 4) : 0
}

/** Follow Overlake's nearest data-palette, including changes from followTheSky. */
export function animateSky(
	canvas: HTMLCanvasElement,
	options: {
		scene?: () => SkyScene
		density?: number | undefined
		fps?: number | undefined
		preserve?: boolean | undefined
		apart?: boolean | undefined
		onDraw?: (frame: NonNullable<ReturnType<typeof paint>>) => void
	} = {},
) {
	const read = options.scene ?? (() => skySceneAt(canvas))
	const limit = Math.min(30, Math.max(1, options.fps ?? 30))
	let renderer = paint(canvas, options)
	if (!renderer) return null

	const events = new AbortController()
	const { signal } = events
	const reduced = matchMedia("(prefers-reduced-motion: reduce)")
	let playing = !reduced.matches
	let visible = true
	let lowPower = false
	let idle = false
	let scale = DEFAULT_SCALE
	let scene = read()
	let time = 0
	let previous = performance.now()
	let next = previous
	let activeUntil = previous + 5000
	let frame = 0
	let timer = 0
	let probe = 0
	let costs: number[] = []

	function redraw() {
		if (
			visible &&
			!document.hidden &&
			renderer &&
			canvas.clientWidth &&
			canvas.clientHeight
		) {
			scene = read()
			renderer.draw(scene, time, scale, idle)
			options.onDraw?.(renderer)
		}
	}
	/**
	 * Times the two display frames after a draw, where its cost shows up. The
	 * next draw waits for it, which at 30 a second it would anyway.
	 */
	function weigh(drawn: number) {
		probe = requestAnimationFrame(() => {
			probe = requestAnimationFrame((now) => {
				probe = 0
				costs = [...costs.slice(-2), (now - drawn) / 2]
				next = Math.max(next, now + restAfter(costs))
			})
		})
	}
	function queue() {
		// Sleep between frames, then hand presentation back to the browser.
		timer = window.setTimeout(
			() => {
				frame = requestAnimationFrame(run)
			},
			Math.max(0, next - performance.now() - 8),
		)
	}
	function run(now: number) {
		if (now >= next - 1 && !probe) {
			idle = now >= activeUntil
			const fps = Math.min(
				limit,
				idle ? (scene.condition === "rain" ? 15 : 12) : 30,
			)
			const interval = 1000 / fps
			time += Math.min(0.25, (now - previous) / 1000)
			previous = now
			// Carry fractional frame times forward without accumulating a backlog.
			next = Math.max(next + interval, now + interval / 2)
			redraw()
			weigh(now)
		}
		queue()
	}
	function cancel() {
		clearTimeout(timer)
		cancelAnimationFrame(frame)
		cancelAnimationFrame(probe)
		probe = 0
	}
	function schedule() {
		cancel()
		idle = false
		if (!visible || document.hidden || !renderer) return
		previous = performance.now()
		activeUntil = previous + 5000
		next = previous + 1000 / limit
		redraw()
		if (playing && !lowPower) queue()
	}
	function wake() {
		activeUntil = performance.now() + 5000
		if (!idle) return
		// Preserve the simulation clock and display the next frame immediately.
		idle = false
		cancel()
		next = performance.now()
		frame = requestAnimationFrame(run)
	}
	for (const event of [
		"pointerdown",
		"pointermove",
		"keydown",
		"scroll",
		"wheel",
	])
		document.addEventListener(event, wake, {
			signal,
			passive: true,
			capture: true,
		})
	function refresh() {
		scene = read()
		schedule()
	}
	const palette = new MutationObserver(refresh)
	for (
		let parent: Element | null = canvas;
		parent;
		parent = parent.parentElement
	) {
		palette.observe(parent, { attributeFilter: ["data-palette"] })
	}
	const sizes = new ResizeObserver(redraw)
	sizes.observe(canvas)
	const sight = new IntersectionObserver(([entry]) => {
		if (!entry || visible === entry.isIntersecting) return
		visible = entry.isIntersecting
		schedule()
	})
	sight.observe(canvas)
	document.addEventListener("visibilitychange", schedule, { signal })
	matchMedia("(prefers-color-scheme: light)").addEventListener(
		"change",
		refresh,
		{ signal },
	)
	reduced.addEventListener(
		"change",
		() => {
			playing = !reduced.matches
			schedule()
		},
		{ signal },
	)
	canvas.addEventListener(
		"webglcontextlost",
		(event) => {
			event.preventDefault()
			renderer = null
			schedule()
		},
		{ signal },
	)
	canvas.addEventListener(
		"webglcontextrestored",
		() => {
			renderer = paint(canvas, options)
			schedule()
		},
		{ signal },
	)
	schedule()
	return {
		map(tone: SkyTone, part?: SkyPart) {
			renderer?.map(tone, part)
		},
		/** Whether there is water on the glass. */
		get glazed() {
			return renderer?.glazed ?? false
		},
		redraw,
		get playing() {
			return playing
		},
		set playing(value: boolean) {
			playing = value
			schedule()
		},
		// Hosts can freeze the weather without losing the user's play preference.
		get lowPower() {
			return lowPower
		},
		set lowPower(value: boolean) {
			if (lowPower === value) return
			lowPower = value
			schedule()
		},
		get scale() {
			return scale
		},
		set scale(value: number) {
			if (!Number.isFinite(value) || value <= 0)
				throw new RangeError("Sky scale must be positive")
			scale = value
			redraw()
		},
		stop() {
			events.abort()
			cancel()
			palette.disconnect()
			sizes.disconnect()
			sight.disconnect()
			renderer?.stop()
			renderer = null
		},
	}
}
