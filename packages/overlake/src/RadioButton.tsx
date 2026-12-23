import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./RadioButton.module.css"
import { hoverSky } from "./hover-sky.ts"

/**
 * One choice among several that share a `name`. A ring with a dot in it.
 *
 * `defaultChecked` says how it starts and then leaves it to the person.
 * `checked` makes it yours to drive: it stays as `checked` says, so keep the
 * value in an atom and update it from `onChange`.
 */
export function RadioButton(
	props: ForwardableProps<{
		children?: Children
		name: string
		value: string
		checked?: boolean
		defaultChecked?: boolean
		disabled?: boolean
		onChange?: (value: string) => void
	}>,
): SpaElement {
	return (
		<radio-button class={css.class}>
			<label {...hoverSky}>
				<input
					type="radio"
					name={props.name}
					value={props.value}
					checked={props.checked}
					defaultChecked={props.defaultChecked}
					disabled={props.disabled}
					onChange={(event) => props.onChange?.(event.currentTarget.value)}
				/>
				<radio-mark data-opens="" />
				<span>{props.children}</span>
			</label>
		</radio-button>
	)
}
