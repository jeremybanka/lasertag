import type { Daypart, SkyCondition } from "./sky.ts"
import { DAYPARTS, SKY_CONDITIONS, UNKNOWN_SKY } from "./sky.ts"
import type { SkyScene } from "./sky-shader.ts"
import { paintSky } from "./sky-shader.ts"

/**
 * The sky behind the whole page: one canvas fixed to the window, under
 * everything in the body, following the root's `data-palette`. Anything
 * with a background of its own covers it, which the page itself must not:
 * keep `data-palette` on the root element, not on the body. Returns a
 * function that takes it down. Experimental.
 */
export function paintSkyBehind(
	options: { scale?: number | undefined } = {},
): () => void {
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
	})
	return () => {
		painter.stop()
		canvas.remove()
	}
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
