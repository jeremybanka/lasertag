import type { Children, SpaElement } from "@atom.io/spa"

import { TileGrid } from "../src/TileGrid.tsx"
import css from "./TileShelf.module.css"

/** Real tiles on their grid, a little smaller than life so that two fit. */
export function TileShelf(props: {
	columns?: number
	children?: Children
}): SpaElement {
	return (
		<tile-shelf class={css.class}>
			<TileGrid columns={props.columns ?? 2}>{props.children}</TileGrid>
		</tile-shelf>
	)
}
