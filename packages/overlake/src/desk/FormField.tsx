import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./FormField.module.css"

/**
 * The text box at a desk: the same pale slab with dark type, one row tall.
 * It answers the pointer before it is clicked, and turns white with an
 * accent border while it is being typed in. One that cannot be used is an
 * outline with faint type, and one that holds something wrong has a border
 * of the error color: the row's remark says what is wrong.
 */
export function FormField(
	props: ForwardableProps<{
		label: string
		/** For a test, and for the browser to know it by. */
		name?: string
		placeholder?: string
		disabled?: boolean
		invalid?: boolean
		value: string
		/** Hears every letter. */
		onChange: (text: string) => void
	}>,
): SpaElement {
	return (
		<form-field class={css.class}>
			<input
				type="text"
				data-stop=""
				name={props.name}
				aria-label={props.label}
				placeholder={props.placeholder}
				disabled={props.disabled}
				aria-invalid={props.invalid ? true : undefined}
				spellcheck={false}
				autocomplete="off"
				value={props.value}
				onInput={(event) => {
					props.onChange(event.currentTarget.value)
				}}
			/>
		</form-field>
	)
}
