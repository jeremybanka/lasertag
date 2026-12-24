import type { Children, SpaElement } from "@atom.io/spa"

import css from "./ButtonLine.module.css"

/** The commands of a plate, side by side while there is room. */
export function ButtonLine(props: { children?: Children }): SpaElement {
	return <button-line class={css.class}>{props.children}</button-line>
}
