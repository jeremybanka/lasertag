import type { Children, SpaElement } from "@atom.io/spa"

import css from "./FormColumn.module.css"

/**
 * One column of a form, under a heading set like a pivot's. Its rows share
 * three tracks, for the name, the control and a remark, so the controls
 * line up down the column the way figures do in a timetable.
 */
export function FormColumn(props: {
	title: string
	children?: Children
}): SpaElement {
	return (
		<form-column class={css.class}>
			<header>{props.title}</header>
			<column-rows>{props.children}</column-rows>
		</form-column>
	)
}
