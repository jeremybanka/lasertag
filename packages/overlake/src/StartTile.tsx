import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import { NoiseGrain } from "./NoiseGrain.tsx"
import css from "./StartTile.module.css"
import { SkyWindow } from "./SkyWindow.tsx"
import { tilt } from "./tilt.ts"

/**
 * A Start tile: a flat square of the accent color with a title in its lower
 * left corner. Whatever it is given as children becomes its artwork. A tile
 * is a door into something, so it is always a button.
 *
 * Inside a `data-grain` scope each tile has grain of its own.
 */
export function StartTile(
	props: ForwardableProps<{
		title: string
		children?: Children
		count?: number
		size?: `medium` | `wide`
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	return (
		<start-tile class={css.class} data-size={props.size ?? `medium`}>
			<button type="button" onClick={props.onClick} {...tilt}>
				<SkyWindow depth="tile" />
				<tile-art>{props.children}</tile-art>
				{props.count ? <data value={props.count}>{props.count}</data> : null}
				<strong>{props.title}</strong>
				<NoiseGrain scoped blend="tile" />
			</button>
		</start-tile>
	)
}
