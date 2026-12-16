import { skySceneAt } from "../src/sky-behind.ts"
import { DEFAULT_SCALE, paint } from "./paint.ts"

/** Follow Overlake's nearest data-palette, including changes from followTheSky. */
export function animateSky(canvas: HTMLCanvasElement) {
	let renderer = paint(canvas)
	if (!renderer) return null

	const events = new AbortController()
	const { signal } = events
	const reduced = matchMedia("(prefers-reduced-motion: reduce)")
	let playing = !reduced.matches
	let visible = true
	let scale = DEFAULT_SCALE
	let scene = skySceneAt(canvas)
	let time = 0
	let previous = performance.now()
	let frame = 0

	function redraw() {
		if (visible && !document.hidden) renderer?.draw(scene, time, scale)
	}
	function run(now: number) {
		if (now - previous >= 1000 / 30 - 1) {
			time += Math.min(0.1, (now - previous) * 0.001)
			previous = now
			redraw()
		}
		frame = requestAnimationFrame(run)
	}
	function schedule() {
		cancelAnimationFrame(frame)
		previous = performance.now()
		if (!visible || document.hidden || !renderer) return
		redraw()
		if (playing) frame = requestAnimationFrame(run)
	}
	function refresh() {
		scene = skySceneAt(canvas)
		redraw()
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
			renderer = paint(canvas)
			schedule()
		},
		{ signal },
	)
	schedule()
	return {
		get playing() {
			return playing
		},
		set playing(value: boolean) {
			playing = value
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
			cancelAnimationFrame(frame)
			palette.disconnect()
			sizes.disconnect()
			sight.disconnect()
			renderer?.stop()
			renderer = null
		},
	}
}
