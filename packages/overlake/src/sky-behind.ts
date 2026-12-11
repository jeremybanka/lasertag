import type { Daypart, SkyCondition } from "./sky.ts"
import { DAYPARTS, SKY_CONDITIONS, UNKNOWN_SKY } from "./sky.ts"
import type { SkyScene } from "./sky-shader.ts"
import { paintSky } from "./sky-shader.ts"

export type SkyBehindOptions = {
	/** Canvas pixels per CSS pixel. */
	scale?: number | undefined
	/**
	 * Show the sky only through these elements, a CSS selector, and leave
	 * the rest of the page plain: the sky as a mask for one kind of surface.
	 * The surfaces should have no background of their own. It is one sky,
	 * so it runs on unbroken from one surface to the next.
	 */
	within?: string | undefined
	/**
	 * The token the sky starts from: the page color, `--bg-color`, behind
	 * the whole page, and the sky's own ground, `--bg-sky`, within
	 * surfaces, unless named.
	 */
	ground?: string | undefined
}

/**
 * The sky behind the whole page: one canvas fixed to the window, under
 * everything in the body, following the root's `data-palette`. Anything
 * with a background of its own covers it, which the page itself must not:
 * keep `data-palette` on the root element, not on the body. Returns a
 * function that takes it down. Experimental.
 */
export function paintSkyBehind(options: SkyBehindOptions = {}): () => void {
	const canvas = document.createElement(`canvas`)
	canvas.setAttribute(`aria-hidden`, `true`)
	// Fixed to the window and under everything in the body.
	Object.assign(canvas.style, {
		position: `fixed`,
		inset: `0`,
		zIndex: `-1`,
		display: `block`,
		width: `100vw`,
		height: `100vh`,
		pointerEvents: `none`,
	})
	document.body.prepend(canvas)
	const painter = paintSky(canvas, {
		scene: () => skySceneAt(document.documentElement),
		scale: options.scale,
		ground: options.ground ?? (options.within ? `--bg-sky` : undefined),
	})
	const stopMask = options.within ? maskTo(canvas, options.within) : () => {}
	return () => {
		stopMask()
		painter.stop()
		canvas.remove()
	}
}

/**
 * Clips `canvas`, fixed to the window, to wherever the elements `selector`
 * finds are, every frame, so they move and scroll with it.
 */
function maskTo(canvas: HTMLCanvasElement, selector: string): () => void {
	let frame = 0
	let last = ``
	const clip = () => {
		frame = requestAnimationFrame(clip)
		const parts: string[] = []
		for (const element of document.querySelectorAll(selector)) {
			const { left, top, right, bottom } = element.getBoundingClientRect()
			if (right <= left || bottom <= top) continue
			const [x0, y0, x1, y1] = [left, top, right, bottom].map(Math.round)
			parts.push(`M${x0} ${y0}H${x1}V${y1}H${x0}Z`)
		}
		const next = parts.length ? `path("${parts.join(``)}")` : `inset(50%)`
		if (next !== last) canvas.style.clipPath = last = next
	}
	clip()
	return () => cancelAnimationFrame(frame)
}

/** The sky the nearest `data-palette` names, or the unknown sky. */
export function skySceneAt(element: Element | null): SkyScene {
	const named =
		element?.closest<HTMLElement>(`[data-palette]`)?.dataset[`palette`]
	const [condition, daypart] = parseSky(named)
	return { condition, daypart }
}

/** The condition and daypart a sky palette's name holds, or the unknown sky. */
function parseSky(name: string | undefined): [SkyCondition, Daypart] {
	const daypart = DAYPARTS.find((part) => name?.endsWith(`-${part}`))
	const condition = SKY_CONDITIONS.find(
		(candidate) => name === `${candidate}-${daypart}`,
	)
	if (condition && daypart) return [condition, daypart]
	const light = matchMedia(`(prefers-color-scheme: light)`).matches
	return [UNKNOWN_SKY, light ? `day` : `night`]
}
