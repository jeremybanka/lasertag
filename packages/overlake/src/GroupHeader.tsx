import type { SpaElement } from "@atom.io/spa"

import css from "./GroupHeader.module.css"
import { NoiseGrain } from "./NoiseGrain.tsx"
import { SkyWindow } from "./SkyWindow.tsx"

/**
 * The square that heads a group in a long list: a small tile with the
 * group's letter, or a short word, set in its bottom corner. Like a tile it
 * is a window onto the sky, and inside a `data-grain` scope it has grain of
 * its own.
 */
export function GroupHeader(props: { label: string }): SpaElement {
	return (
		<group-header class={css.class}>
			<SkyWindow depth="tile" />
			<b>{props.label}</b>
			<NoiseGrain scoped blend="tile" />
		</group-header>
	)
}
