import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./TileGrid.module.css"

/**
 * The Start screen's grid: tiles in fixed columns with a twelve-pixel gutter.
 *
 * Set `feather` and the grid is also a `FeatherGroup`: inside a `TurnstileView`
 * with `feather` set, each tile swings on its own, trailing the tile before
 * it, as they do when an application launches from Start. The pressed tile is
 * the last to go. The number is the group's `order`.
 */
export function TileGrid(
	props: ForwardableProps<{
		children?: Children
		columns?: number
		feather?: number
	}>,
): SpaElement {
	return (
		<tile-grid
			class={css.class}
			data-feather={props.feather}
			style={{ "--tile-columns": props.columns ?? 2 }}
		>
			{props.children}
		</tile-grid>
	)
}
