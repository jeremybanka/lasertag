import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { sheetPivotAtom } from "./form-state.ts"
import css from "./FormColumn.module.css"

/**
 * One column of a form, under a heading set like a pivot's. Its rows share
 * three tracks, for the name, the control and a remark, so the controls
 * line up down the column the way figures do in a timetable.
 *
 * On a folded sheet it shows only while the sheet is turned to it, and the
 * sheet's own row of titles stands in for its heading.
 */
export function FormColumn(props: {
	/** Left out where a pivot already says it. */
	title?: string
	children?: Children
}): SpaElement {
	const getPivot = useGetter(sheetPivotAtom)
	return (
		<form-column
			class={css.class}
			data-current={
				props.title === undefined || getPivot() === props.title ? `` : undefined
			}
		>
			{props.title === undefined ? null : <header>{props.title}</header>}
			<column-rows>{props.children}</column-rows>
		</form-column>
	)
}
