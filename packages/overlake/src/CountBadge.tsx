import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./CountBadge.module.css"

/** A number, or a very short word, in the fill color: a circle, or a pill where it is wider. */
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
