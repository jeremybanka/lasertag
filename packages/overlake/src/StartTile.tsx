import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import type { AccentHue } from "./colorclock.ts"
import { NoiseGrain } from "./NoiseGrain.tsx"
import css from "./StartTile.module.css"
import { tilt } from "./tilt.ts"

/**
 * A Start tile: a flat square of the accent color with a title in its lower
 * left corner. Whatever it is given as children becomes its artwork. A tile
 * is a door into something, so it is always a button.
 *
 * `hue` moves one tile to another hour of the Colorclock. Inside a
 * `data-palette` it does nothing: there, every tile is the palette's color.
 *
 * Inside a `data-grain` scope each tile has grain of its own.
 */
export function StartTile(
	props: ForwardableProps<{
		title: string
		children?: Children
		count?: number
		size?: `medium` | `wide`
		hue?: AccentHue
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	return (
		<start-tile
			class={css.class}
			data-size={props.size ?? `medium`}
			data-accent={props.hue}
		>
			<button type="button" onClick={props.onClick} {...tilt}>
				<tile-art>{props.children}</tile-art>
				{props.count ? <data value={props.count}>{props.count}</data> : null}
				<strong>{props.title}</strong>
				<NoiseGrain scoped />
			</button>
		</start-tile>
	)
}
