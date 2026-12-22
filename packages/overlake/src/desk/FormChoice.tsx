import type { SpaElement } from "@atom.io/spa"

import { sideways } from "../foundations/keys.ts"
import css from "./FormChoice.module.css"

/**
 * A choice of one from a few, with every option in view. On a phone a short
 * list folds away and radio buttons stack, because there is no room; a desk
 * has the room, so nothing has to be opened to see what the choices are,
 * and one click chooses.
 *
 * This is the desk's radio buttons and its short list picker.
 */
export function FormChoice<Option extends string>(props: {
	label: string
	options: readonly Option[]
	/** Which is chosen. */
	value: Option
	onChange: (option: Option) => void
}): SpaElement {
	return (
		<form-choice
			class={css.class}
			role="radiogroup"
			tabIndex={0}
			data-stop=""
			aria-label={props.label}
			onKeyDown={(event) => {
				const turn = sideways(event, `desk`)
				if (turn === undefined) return
				event.preventDefault()
				const at = props.options.indexOf(props.value)
				const next = props.options[at + turn]
				if (next !== undefined) props.onChange(next)
			}}
		>
			{props.options.map((option) => (
				<button
					key={option}
					type="button"
					role="radio"
					tabIndex={-1}
					aria-checked={props.value === option}
					onMouseDown={(event) => {
						// The group holds the focus, not the option.
						event.preventDefault()
						event.currentTarget.parentElement?.focus()
					}}
					onClick={() => {
						props.onChange(option)
					}}
				>
					{option}
				</button>
			))}
		</form-choice>
	)
}
