import type { Children, SpaElement } from "@atom.io/spa"

import css from "./FormPair.module.css"

/** Two controls that are one measure, like across and down, side by side. */
export function FormPair(props: { children?: Children }): SpaElement {
	return <form-pair class={css.class}>{props.children}</form-pair>
}
