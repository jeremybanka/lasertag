import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import type { GrainOptions } from "./grain.ts"
import { grainImage } from "./grain.ts"
import css from "./NoiseGrain.module.css"

let grains = 0

/** Two numbers in [0, 1) that are far apart for neighboring seeds. */
function scatter(seed: number): [x: number, y: number] {
	return [(seed * 0.7548776662466927) % 1, (seed * 0.5698402909980532) % 1]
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
 * blend inside it. Inside a `DitherBackdrop` it is cut to the field's shape.
 *
 * `blend="surface"` is the atom.io recipe, soft light. Soft light does
 * nothing to pure black, so `blend="ground"` is for the page itself: the
 * palette screens it on lightly where the page is black, and uses soft light
 * where the page is grey.
 *
 * `strength` scales the palette's opacity, and `size` is the width of one
 * tile of grain in reference pixels. Left unset, both of those and the image
 * can be set for everything inside an element with `--grain-strength`,
 * `--grain-size` and `--grain-image`.
 *
 * `scoped` is for grain a component builds into itself: it shows only inside
 * an element with `data-grain`, so grain is one switch for a whole screen.
 */
export function NoiseGrain(
	props: ForwardableProps<
		GrainOptions & {
			blend?: `ground` | `surface`
			strength?: number
			size?: number
			seed?: number
			scoped?: boolean
		}
	>,
): SpaElement {
	const { blend, strength, size, seed, scoped, ...options } = props
	const [x, y] = scatter(seed ?? ++grains)
	const custom = Object.values(options).some((value) => value !== undefined)
	return (
		<noise-grain
			class={css.class}
			aria-hidden="true"
			data-blend={blend ?? `surface`}
			data-scoped={scoped ? `` : undefined}
			style={{
				"--grain-x": `${(x * 100).toFixed(1)}%`,
				"--grain-y": `${(y * 100).toFixed(1)}%`,
				"--grain-image": custom ? grainImage(options) : undefined,
				"--grain-strength": strength,
				"--grain-size":
					size === undefined ? undefined : `calc(${size} * var(--rpx))`,
			}}
		/>
	)
}
