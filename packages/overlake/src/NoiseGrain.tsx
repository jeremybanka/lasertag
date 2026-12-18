import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import type { GrainOptions } from "./grain.ts"
import { drawGrainOnce, grainHalves } from "./grain.ts"
import css from "./NoiseGrain.module.css"

let grains = 0

/**
 * Two offsets that are far apart for neighboring seeds, in whole pixels:
 * between pixels the browser would smooth half of the grain away.
 */
function scatter(seed: number): [x: number, y: number] {
	return [0.7548776662466927, 0.5698402909980532].map((step) =>
		Math.round(((seed * step) % 1) * 1024),
	) as [number, number]
}

/**
 * Grain for the one surface it is put in. Experimental.
 *
 * Grain belongs to a surface, not to the screen: each `NoiseGrain` starts its
 * noise somewhere different, so a tile, the field behind it and the page
 * under both each have their own, and each keeps it as it moves. `seed` pins
 * where one starts.
 *
 * It fills its nearest positioned ancestor, takes no clicks, and blends with
 * what is under it there. Give that ancestor `isolation: isolate` to keep the
 * blend inside it, and a background with it: anything that isolates, as a
 * transform or `contain: paint` also does, hides the page from the grain, and
 * grain over nothing is black. Inside a `DitherBackdrop` it is cut to the field's shape.
 *
 * It is a step in lightness, up as often as down, so it adds texture and
 * leaves the surface its own color on average. The palette solves how big a
 * step: the same to the eye on every page. `blend` says what it is on: the
 * page or a plain control, `glass` over moving weather, or a `tile`.
 *
 * `strength` scales the palette's step, and `size` is the width of one
 * tile of grain in reference pixels. Left unset, both of those and the noise
 * can be set for everything inside an element with `--grain-strength`,
 * `--grain-size` and the two images of `grainHalves`.
 *
 * `scoped` is for grain a component builds into itself: it shows only inside
 * an element with `data-grain`, so grain is one switch for a whole screen.
 */
export function NoiseGrain(
	props: ForwardableProps<
		Omit<GrainOptions, `half`> & {
			blend?: `surface` | `glass` | `tile`
			strength?: number
			size?: number
			seed?: number
			scoped?: boolean
		}
	>,
): SpaElement {
	const { blend, strength, size, seed, scoped, ...options } = props
	const [x, y] = scatter(seed ?? ++grains)
	// A grain of another size keeps the filter: a picture would be stretched.
	const custom =
		size !== undefined ||
		Object.values(options).some((value) => value !== undefined)
	drawGrainOnce()
	return (
		<noise-grain
			class={css.class}
			aria-hidden="true"
			data-blend={blend ?? `surface`}
			data-scoped={scoped ? `` : undefined}
			style={{
				"--grain-x": `${x}px`,
				"--grain-y": `${y}px`,
				...(custom ? grainHalves(options) : undefined),
				"--grain-strength": strength,
				"--grain-size":
					size === undefined ? undefined : `calc(${size} * var(--rpx))`,
			}}
		/>
	)
}
