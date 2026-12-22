import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./FormColumn.module.css"

/**
 * One column of a form. Its rows share three tracks, for the name, the
 * control and a remark, so the controls line up down the column the way
 * figures do in a timetable.
 */
export function FormColumn(
	props: ForwardableProps<{ children?: Children }>,
): SpaElement {
	return <form-column class={css.class}>{props.children}</form-column>
}
