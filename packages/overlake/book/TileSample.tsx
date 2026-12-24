import type { Children, SpaElement } from "@atom.io/spa"

import { StartTile } from "../src/StartTile.tsx"
import css from "./TileSample.module.css"

/** A tile in a figure, as far as it has been put together. It cannot be pressed. */
export function TileSample(props: {
	name?: string
	count?: number
	children?: Children
}): SpaElement {
	return (
		<tile-sample class={css.class} aria-hidden="true" inert>
			<StartTile title={props.name ?? ``} count={props.count ?? 0}>
				{props.children}
			</StartTile>
		</tile-sample>
	)
}
