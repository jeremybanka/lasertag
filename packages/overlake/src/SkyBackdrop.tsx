import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { Daypart, SkyCondition } from "./sky.ts"
import { DAYPARTS, SKY_CONDITIONS, UNKNOWN_SKY } from "./sky.ts"
import type { SkyPainter, SkyScene } from "./sky-shader.ts"
import { paintSky } from "./sky-shader.ts"
import css from "./SkyBackdrop.module.css"

/**
 * The weather outside, moving behind the page: a glow where the sun is,
 * stars at night, drifting cloud, rain, snow or smog. Experimental.
 *
 * It reads the sky from the nearest `data-palette` (`rain-dusk` and so on),
 * so on a page that `followTheSky` keeps it follows on its own, and fades
 * from one condition to the next with the palette. With no sky palette it
 * shows the sky of nowhere in particular, overcast. `condition` and
 * `daypart` pin one instead.
 *
 * It paints only in the page color and the palette's three washes, never
 * stronger than `--bg-wash-3`, so text over it keeps its contrast. Under
 * `prefers-reduced-motion` it holds still.
 *
 * It fills its nearest positioned ancestor, like `DitherBackdrop`, so give
 * the content over it `position: relative`.
 */
export function SkyBackdrop(
	props: ForwardableProps<{
		condition?: SkyCondition
		daypart?: Daypart
		/** Canvas pixels per CSS pixel; the sky is soft, so half is plenty. */
		scale?: number
	}>,
): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	let painter: SkyPainter | null = null

	const scene = (): SkyScene => {
		const named =
			canvas?.closest<HTMLElement>(`[data-palette]`)?.dataset[`palette`]
		const [condition, daypart] = parseSky(named)
		return {
			condition: props.condition ?? condition,
			daypart: props.daypart ?? daypart,
		}
	}

	onMount(() => {
		if (canvas) painter = paintSky(canvas, { scene, scale: props.scale })
	})
	onCleanup(() => painter?.stop())

	return (
		<sky-backdrop class={css.class} aria-hidden="true">
			<canvas
				ref={(element) => {
					canvas = element
				}}
			/>
		</sky-backdrop>
	)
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
