import type { SpaElement } from "@atom.io/spa"

import css from "./Stars.module.css"

/** How many stars of five, as type: the given ones in ink, the rest faint. */
export function Stars(props: { count: number }): SpaElement {
	return (
		<star-count
			class={css.class}
			role="img"
			aria-label={`${props.count} of 5 stars`}
		>
			<b aria-hidden="true">{`★`.repeat(props.count)}</b>
			<span aria-hidden="true">{`★`.repeat(5 - props.count)}</span>
		</star-count>
	)
}
