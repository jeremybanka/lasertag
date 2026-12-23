import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import { hoverSky } from "../hover-sky.ts"
import css from "./FormCheck.module.css"

/**
 * The check box at a desk: the same outlined square, small enough for a
 * pointer, with its label beside it. Space ticks it, and so does a click
 * anywhere on the label.
 */
export function FormCheck(
	props: ForwardableProps<{
		name?: string
		value: boolean
		onChange: (value: boolean) => void
		disabled?: boolean
		children?: Children
	}>,
): SpaElement {
	return (
		<form-check class={css.class}>
			<label {...hoverSky}>
				<input
					type="checkbox"
					data-stop=""
					name={props.name}
					disabled={props.disabled}
					checked={props.value}
					onChange={(event) => {
						props.onChange(event.currentTarget.checked)
					}}
				/>
				<check-mark data-opens="" />
				<span>{props.children}</span>
			</label>
		</form-check>
	)
}
