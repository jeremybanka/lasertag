import type { SpaElement } from "@atom.io/spa"

import type { PixelIconName } from "./pixels.ts"
import { PIXEL_CELLS, PIXEL_ICON_PATHS } from "./pixels.ts"
import css from "./PixelIcon.module.css"

/**
 * An icon as small as an icon can be: seven cells by seven, for a mark in a
 * margin or beside a word, where a `MetroIcon` would be a blur. Its cells are
 * big ones melted together at the corners, as a sigil's are, so the two are
 * of a kind.
 *
 * It says how something is, and does nothing: `error`, `warning`, `success`,
 * and `presence`, which says only that somebody or something is there.
 *
 * Its color is the color of the text around it. A cell is one pixel, so it is
 * seven pixels square; set `--pixel` for a bigger one, in whole pixels. With
 * a `label` it is an image of that, and without one it is decoration.
 */
export function PixelIcon(props: {
	name: PixelIconName
	label?: string
}): SpaElement {
	return (
		<pixel-icon
			class={css.class}
			role={props.label ? `img` : undefined}
			aria-label={props.label}
			aria-hidden={props.label ? undefined : `true`}
		>
			<svg viewBox={`0 0 ${PIXEL_CELLS} ${PIXEL_CELLS}`}>
				<path d={PIXEL_ICON_PATHS[props.name]} />
			</svg>
		</pixel-icon>
	)
}
