import type { Children, SpaElement } from "@atom.io/spa"

import css from "./FormRow.module.css"

/**
 * One row of a form: what the control is called, the control, and room for
 * a remark. It is a timetable row, and the row with the keyboard's focus is
 * marked the way the cursor row is in a list.
 */
export function FormRow(props: {
	label?: string
	remark?: Children
	children?: Children
}): SpaElement {
	return (
		<form-row class={css.class}>
			<small>{props.label}</small>
			<row-control>{props.children}</row-control>
			<span>{props.remark}</span>
		</form-row>
	)
}
