import { skySceneAt } from "./sky-behind.ts"
import type { SkyPainter } from "./sky-shader.ts"
import { paintSky } from "./sky-shader.ts"

/**
 * One sky for the whole window, seen only through the surfaces that open a
 * window onto it. The sky is drawn once, into a canvas the size of the
 * window that is never shown, and each window copies the part of it that
 * lies behind it. Windows anywhere, a tile, a bar, a dialog in the top
 * layer, see the same sky in the same place, so it runs on unbroken from
 * one to the next.
 *
 * The sky starts from `--bg-sky`, the ground of a surface the sky shows
 * through, and is drawn only while some window is in view.
 */

/** Canvas pixels per CSS pixel; the sky is soft, so half is plenty. */
const SCALE = 0.5

const windows = new Set<HTMLCanvasElement>()
let source: HTMLCanvasElement | null = null
let painter: SkyPainter | null = null
let frame = 0
let drawn = 0
let copied = -1
const placed = new WeakMap<HTMLCanvasElement, string>()

function start(): void {
	source = document.createElement(`canvas`)
	source.setAttribute(`aria-hidden`, `true`)
	Object.assign(source.style, {
		position: `fixed`,
		inset: `0`,
		width: `100vw`,
		height: `100vh`,
		visibility: `hidden`,
		pointerEvents: `none`,
	})
	document.body.append(source)
	painter = paintSky(source, {
		scene: () => skySceneAt(document.documentElement),
		scale: SCALE,
		ground: `--bg-sky`,
		preserve: true,
		onDraw: () => {
			drawn++
		},
	})
}

function stop(): void {
	painter?.stop()
	source?.remove()
	painter = null
	source = null
}

/** Copies the sky into every window in view, each frame. */
function copy(): void {
	frame = windows.size ? requestAnimationFrame(copy) : 0
	const open: [HTMLCanvasElement, DOMRect][] = []
	for (const canvas of windows) {
		const rect = canvas.getBoundingClientRect()
		const shown =
			rect.width > 0 &&
			rect.height > 0 &&
			(canvas.checkVisibility?.({ visibilityProperty: true }) ?? true)
		const inView =
			rect.bottom > 0 &&
			rect.right > 0 &&
			rect.top < innerHeight &&
			rect.left < innerWidth
		if (shown && inView) open.push([canvas, rect])
	}
	if (open.length === 0) {
		if (source) stop()
		return
	}
	if (!source) start()
	if (!source || source.width < 2) return
	const fresh = drawn !== copied
	copied = drawn
	const x = source.width / innerWidth
	const y = source.height / innerHeight
	for (const [canvas, { left, top, width, height }] of open) {
		const place = `${left}|${top}|${width}|${height}`
		if (!fresh && placed.get(canvas) === place) continue
		placed.set(canvas, place)
		const w = Math.max(1, Math.round(width * SCALE))
		const h = Math.max(1, Math.round(height * SCALE))
		if (canvas.width !== w || canvas.height !== h) {
			canvas.width = w
			canvas.height = h
		}
		canvas
			.getContext(`2d`)
			?.drawImage(source, left * x, top * y, width * x, height * y, 0, 0, w, h)
	}
}

/**
 * Opens `canvas` as a window onto the one sky, until the returned function
 * closes it. The canvas should fill the surface it is a window in.
 */
export function openSkyWindow(canvas: HTMLCanvasElement): () => void {
	windows.add(canvas)
	frame ||= requestAnimationFrame(copy)
	return () => {
		windows.delete(canvas)
		if (windows.size === 0) {
			cancelAnimationFrame(frame)
			frame = 0
			stop()
		}
	}
}
