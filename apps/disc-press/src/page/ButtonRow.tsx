import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ButtonRow.module.css"

/** A few buttons side by side, and a word on them if there is one. */
export function ButtonRow(
	props: ForwardableProps<{ children?: Children }>,
): SpaElement {
	return <button-row class={css.class}>{props.children}</button-row>
}
