import type { SpaElement } from "@atom.io/spa"

import css from "./TextBox.module.css"

/**
 * A text field. On the dark ground it is a pale slab with dark type, and it
 * turns fully white with an accent border while it has focus. `multiline`
 * makes it a text area; `invalid` prints a problem underneath.
 *
 * `defaultValue` says what the field starts with and then leaves it to the
 * person. `value` makes it yours to drive: it keeps what `value` says, so
 * keep the text in an atom and update it from `onInput`.
 */
export function TextBox(props: {
	header?: string
	name?: string
	type?: `text` | `password` | `email` | `search` | `number` | `tel` | `url`
	value?: string
	defaultValue?: string
	placeholder?: string
	multiline?: boolean
	disabled?: boolean
	invalid?: string
	onInput?: (value: string) => void
}): SpaElement {
	return (
		<text-box
			class={css.class}
			data-invalid={props.invalid ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
		>
			<label>
				{props.header ? <span>{props.header}</span> : null}
				{props.multiline ? (
					<textarea
						name={props.name}
						value={props.value}
						defaultValue={props.defaultValue}
						placeholder={props.placeholder}
						disabled={props.disabled}
						aria-invalid={props.invalid ? `true` : undefined}
						rows={4}
						onInput={(event) => props.onInput?.(event.currentTarget.value)}
					/>
				) : (
					<input
						type={props.type ?? `text`}
						name={props.name}
						value={props.value}
						defaultValue={props.defaultValue}
						placeholder={props.placeholder}
						disabled={props.disabled}
						aria-invalid={props.invalid ? `true` : undefined}
						onInput={(event) => props.onInput?.(event.currentTarget.value)}
					/>
				)}
				{props.invalid ? <small role="alert">{props.invalid}</small> : null}
			</label>
		</text-box>
	)
}
