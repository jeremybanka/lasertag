import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./CheckBox.module.css"
import { hoverSky } from "./hover-sky.ts"

/**
 * A square box with a three-pixel outline. Its label sits to the right.
 *
 * `defaultChecked` says how it starts and then leaves it to the person.
 * `checked` makes it yours to drive: it stays as `checked` says, so keep the
 * value in an atom and update it from `onChange`.
 *
 * A box with no words beside it, such as one that checks a table row, needs
 * a `label` to be known by.
 */
export function CheckBox(
	props: ForwardableProps<{
		children?: Children
		label?: string
		name?: string
		checked?: boolean
		defaultChecked?: boolean
		disabled?: boolean
		onChange?: (checked: boolean) => void
	}>,
): SpaElement {
	return (
		<check-box class={css.class}>
			<label {...hoverSky}>
				<input
					type="checkbox"
					aria-label={props.label}
					name={props.name}
					checked={props.checked}
					defaultChecked={props.defaultChecked}
					disabled={props.disabled}
					onChange={(event) => props.onChange?.(event.currentTarget.checked)}
				/>
				<check-mark data-opens="" />
				<span>{props.children}</span>
			</label>
		</check-box>
	)
}
