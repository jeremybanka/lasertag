import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import type { DitherOptions } from "./dither.ts"
import { ditherMask } from "./dither.ts"
import css from "./DitherBackdrop.module.css"

/**
 * An automatic backdrop: a dithered field that rises from the bottom of
 * whatever it is put in. Experimental.
 *
 * It fills its nearest positioned ancestor and sits wherever it falls in the
 * painting order, so give the content over it `position: relative`.
 *
 * Its color is one of the palette's three washes (`--bg-wash-1` to `3`): the
 * page color moved toward the tile color until it stands a mild contrast
 * from the page, 1.15, 1.3 or 1.5 to 1, the same in every palette. `level`
 * picks which; second-line text stays readable on all three. `cell` is the size of one cell in reference pixels; multiples of 10
 * land on whole screen pixels at the default scale.
 *
 * Anything given as children is cut to the field's shape along with it, which
 * is how a `NoiseGrain` grains the field and leaves the page alone.
 */
export function DitherBackdrop(
	props: ForwardableProps<
		DitherOptions & {
			cell?: number
			level?: 1 | 2 | 3
			children?: Children
		}
	>,
): SpaElement {
	const { cell, level, children, ...options } = props
	const mask = ditherMask(options)
	return (
		<dither-backdrop
			class={css.class}
			aria-hidden="true"
			style={{
				"--dither-mask": mask.image,
				"--dither-columns": mask.columns,
				"--dither-rows": mask.rows,
				"--dither-cell": `calc(${cell ?? 30} * var(--rpx))`,
				"--dither-color": `var(--bg-wash-${level ?? 2})`,
			}}
		>
			{children}
		</dither-backdrop>
	)
}
