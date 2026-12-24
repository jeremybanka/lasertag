import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import { NoiseGrain } from "./NoiseGrain.tsx"
import { sigilBeside } from "./sigil-beside.ts"
import { SigilMark } from "./SigilMark.tsx"
import css from "./StartTile.module.css"
import { SkyPicture } from "./SkyPicture.tsx"
import { SkyWindow } from "./SkyWindow.tsx"
import { tilt } from "./tilt.ts"

/**
 * A Start tile: a square skylight with a title in its lower left
 * corner. It never takes the accent. Whatever it is given as children becomes its artwork. A tile
 * is a door into something, so it is always a button.
 *
 * `image` is a photograph that fills the tile, with the title over its
 * corner in white: a person pinned to Start is their picture, edge to edge.
 * A picture has no grain and is not a skylight.
 *
 * `sign` is the name of the person or document the tile is. The sign made
 * from it stands in the upper-right corner, half the tile across, on a tile
 * with no picture, where it is the face. Over a picture it is tiny and white
 * and in the upper-left corner, where it says who this is on any screen that
 * shows only signs. A `count` is always in the upper-right corner: the larger
 * sign leaves out the cells it would touch, and does not move.
 *
 * Inside a `data-grain` scope each tile has grain of its own.
 */
export function StartTile(
	props: ForwardableProps<{
		title: string
		image?: string | undefined
		sign?: string | undefined
		children?: Children
		count?: number
		size?: `medium` | `wide`
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	return (
		<start-tile class={css.class} data-size={props.size ?? `medium`}>
			<button
				type="button"
				data-content=""
				data-picture={props.image ? `` : undefined}
				data-counted={props.count && props.sign ? `` : undefined}
				style={{ "--count-figures": String(props.count ?? 0).length }}
				onClick={props.onClick}
				{...tilt}
			>
				{props.image ? (
					<tile-picture>
						<SkyPicture src={props.image} alt="" draggable={false} />
					</tile-picture>
				) : (
					<SkyWindow depth="tile" />
				)}
				<tile-art>{props.children}</tile-art>
				{props.count ? <data value={props.count}>{props.count}</data> : null}
				{props.sign ? (
					<tile-sign>
						<SigilMark
							name={props.sign}
							pattern={
								props.count && !props.image
									? sigilBeside(props.sign, props.count)
									: undefined
							}
							look={props.image ? `ink` : `ground`}
							width="100%"
						/>
					</tile-sign>
				) : null}
				<strong>{props.title}</strong>
				{props.image ? null : <NoiseGrain scoped blend="tile" />}
			</button>
		</start-tile>
	)
}
