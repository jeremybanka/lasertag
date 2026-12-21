import type { SpaElement } from "@atom.io/spa"

import css from "./FacetButton.module.css"

/** A filter's name and what it is set to, as a word to press. */
export function FacetButton(props: {
	name: string
	value: string
	set: boolean
}): SpaElement {
	return (
		<button
			type="button"
			class={css.class}
			data-set={props.set ? `` : undefined}
			aria-label={`${props.name}: ${props.value}`}
		>
			<span>{props.name}</span>
			<b>{props.value}</b>
		</button>
	)
}
