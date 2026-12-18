import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { formFlagAtoms } from "./form-state.ts"
import css from "./FormCheck.module.css"

/**
 * The check box at a desk: the same outlined square, small enough for a
 * pointer, with its label beside it. Space ticks it, and so does a click
 * anywhere on the label.
 */
export function FormCheck(props: {
	name: string
	disabled?: boolean
	children?: Children
}): SpaElement {
	const isChecked = useGetter(formFlagAtoms, props.name)
	const setChecked = useSetter(formFlagAtoms, props.name)
	return (
		<form-check class={css.class}>
			<label>
				<input
					type="checkbox"
					data-stop=""
					name={props.name}
					disabled={props.disabled}
					checked={isChecked()}
					onChange={(event) => {
						setChecked(event.currentTarget.checked)
					}}
				/>
				<check-mark />
				<span>{props.children}</span>
			</label>
		</form-check>
	)
}
