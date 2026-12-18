import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./CountBadge.module.css"

/** A number, or a very short word, in a small block of the fill color: square, as every corner is. */
export function CountBadge(
	props: ForwardableProps<{
		count: number | string
		label?: string
	}>,
): SpaElement {
	return (
		<count-badge class={css.class}>
			<b aria-label={props.label}>{props.count}</b>
		</count-badge>
	)
}
