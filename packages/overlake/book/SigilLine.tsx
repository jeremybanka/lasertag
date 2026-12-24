import type { Children, SpaElement } from "@atom.io/spa"

import css from "./SigilLine.module.css"

/** Sigils, or what is set beside them, in a line along one foot. */
export function SigilLine(props: { children?: Children }): SpaElement {
	return <sigil-line class={css.class}>{props.children}</sigil-line>
}
