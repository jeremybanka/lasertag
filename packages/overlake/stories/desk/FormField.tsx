import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { formTextAtoms } from "./form-state.ts"
import css from "./FormField.module.css"

/**
 * The text box at a desk: the same pale slab with dark type, one row tall.
 * It answers the pointer before it is clicked, and turns white with an
 * accent border while it is being typed in.
 */
export function FormField(props: {
	name: string
	label: string
	placeholder?: string
	/** What it says, where the form does not keep it. `onChange` hears the rest. */
	value?: string
	onChange?: (text: string) => void
}): SpaElement {
	const getKept = useGetter(formTextAtoms, props.name)
	const keep = useSetter(formTextAtoms, props.name)
	const getText = (): string => props.value ?? getKept()
	const setText = (text: string): void => {
		if (props.onChange) props.onChange(text)
		else keep(text)
	}
	return (
		<form-field class={css.class}>
			<input
				type="text"
				data-stop=""
				name={props.name}
				aria-label={props.label}
				placeholder={props.placeholder}
				spellcheck={false}
				autocomplete="off"
				value={getText()}
				onInput={(event) => {
					setText(event.currentTarget.value)
				}}
			/>
		</form-field>
	)
}
