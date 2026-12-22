import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./FormRow.module.css"

/**
 * One row of a form: what the control is called, the control, and room for
 * a remark. It is a timetable row, and the row with the keyboard's focus is
 * marked the way the cursor row is in a list.
 *
 * `wrong` makes the remark an error: it is set in the error color and said
 * aloud when it changes.
 */
export function FormRow(
	props: ForwardableProps<{
		label?: string
		remark?: Children
		wrong?: boolean
		children?: Children
	}>,
): SpaElement {
	return (
		<form-row class={css.class} data-wrong={props.wrong ? `` : undefined}>
			<small>{props.label}</small>
			<row-control>{props.children}</row-control>
			<span role={props.wrong ? `alert` : undefined}>{props.remark}</span>
		</form-row>
	)
}
