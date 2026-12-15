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
 * The sky comes in three depths, and each is drawn, once, only while some
 * window that looks onto it is in view. The weather is the same in all
 * three: only the colors differ.
 */

/** How far a window's sky stands from the page. */
export type SkyDepth = `deep` | `quiet` | `tile`

/**
 * The painter reads the sky's ground and the three washes. A deeper sky is
 * the same four names given deeper colors, on its own canvas alone.
 */
const PAINTED = [`--bg-sky`, `--bg-wash-1`, `--bg-wash-2`, `--bg-wash-3`]

/** Canvas pixels per CSS pixel; the sky is soft, so half is plenty. */
const SCALE = 0.5

type Source = {
	canvas: HTMLCanvasElement
	painter: SkyPainter
	/** Frames drawn, and the last of them the windows have copied. */
	drawn: number
	copied: number
}

const windows = new Map<HTMLCanvasElement, SkyDepth>()
const sources = new Map<SkyDepth, Source>()
let frame = 0
const placed = new WeakMap<HTMLCanvasElement, string>()

function start(depth: SkyDepth): Source {
	const canvas = document.createElement(`canvas`)
	canvas.setAttribute(`aria-hidden`, `true`)
	Object.assign(canvas.style, {
		position: `fixed`,
		inset: `0`,
		width: `100vw`,
		height: `100vh`,
		visibility: `hidden`,
		pointerEvents: `none`,
	})
	if (depth !== `quiet`) {
		PAINTED.forEach((token, index) => {
			canvas.style.setProperty(token, `var(--sky-${depth}-${index + 1})`)
		})
	}
	document.body.append(canvas)
	const source: Source = {
		canvas,
		painter: paintSky(canvas, {
			scene: () => skySceneAt(document.documentElement),
			scale: SCALE,
			ground: `--bg-sky`,
			preserve: true,
			onDraw: () => {
				source.drawn++
			},
		}),
		drawn: 0,
		copied: -1,
	}
	sources.set(depth, source)
	return source
}

function stop(depth: SkyDepth): void {
	const source = sources.get(depth)
	source?.painter.stop()
	source?.canvas.remove()
	sources.delete(depth)
}

/** Copies the sky into every window in view, each frame. */
function copy(): void {
	frame = windows.size ? requestAnimationFrame(copy) : 0
	const open = new Map<SkyDepth, [HTMLCanvasElement, DOMRect][]>()
	for (const [canvas, depth] of windows) {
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
		if (!shown || !inView) continue
		const group = open.get(depth) ?? []
		group.push([canvas, rect])
		open.set(depth, group)
	}
	for (const depth of sources.keys()) if (!open.has(depth)) stop(depth)
	for (const [depth, group] of open) {
		copyInto(group, sources.get(depth) ?? start(depth))
	}
}

function copyInto(group: [HTMLCanvasElement, DOMRect][], source: Source): void {
	if (source.canvas.width < 2) return
	const fresh = source.drawn !== source.copied
	source.copied = source.drawn
	const x = source.canvas.width / innerWidth
	const y = source.canvas.height / innerHeight
	for (const [canvas, { left, top, width, height }] of group) {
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
			?.drawImage(
				source.canvas,
				left * x,
				top * y,
				width * x,
				height * y,
				0,
				0,
				w,
				h,
			)
	}
}

/**
 * Opens `canvas` as a window onto the one sky, at the depth named, until the
 * returned function closes it. The canvas should fill the surface it is a
 * window in.
 */
export function openSkyWindow(
	canvas: HTMLCanvasElement,
	depth: SkyDepth = `quiet`,
): () => void {
	windows.set(canvas, depth)
	frame ||= requestAnimationFrame(copy)
	return () => {
		windows.delete(canvas)
		if (windows.size === 0) {
			cancelAnimationFrame(frame)
			frame = 0
			for (const open of sources.keys()) stop(open)
		}
	}
}
