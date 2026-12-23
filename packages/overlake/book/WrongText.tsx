import type { Children, SpaElement } from "@atom.io/spa"

import css from "./WrongText.module.css"

/** Type with one thing wrong with it. */
export function WrongText(props: {
	fault:
		| `accented`
		| `banner`
		| `boxed`
		| `centered`
		| `faint`
		| `heavy`
		| `pressable`
		| `red`
		| `tiny`
	children?: Children
}): SpaElement {
	return (
		<wrong-text class={css.class} data-fault={props.fault}>
			{props.children}
		</wrong-text>
	)
}
