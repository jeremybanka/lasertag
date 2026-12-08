import type { SpaElement } from "@atom.io/spa"

import css from "./GroupHeader.module.css"

/**
 * The square that heads a group in a long list: an accent-colored block with
 * the group's letter, or a short word, set in its bottom corner.
 */
export function GroupHeader(props: { label: string }): SpaElement {
	return (
		<group-header class={css.class}>
			<b>{props.label}</b>
		</group-header>
	)
}
