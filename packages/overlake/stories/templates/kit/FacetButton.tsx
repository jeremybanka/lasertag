import type { SpaElement } from "@atom.io/spa"

import css from "./FacetButton.module.css"

/**
 * A filter's name and what it is set to, in two words to press. Set to
 * something that is two by itself (`Lin Wei`, `over €50`), it is only that.
 */
export function FacetButton(props: {
	name: string
	value: string
	set: boolean
}): SpaElement {
	return (
		<button
			type="button"
			data-content=""
			class={css.class}
			data-set={props.set ? `` : undefined}
			aria-label={`${props.name}: ${props.value}`}
		>
			{props.set && props.value.includes(` `) ? null : (
				<span>{props.name}</span>
			)}
			<b>{props.value}</b>
		</button>
	)
}
