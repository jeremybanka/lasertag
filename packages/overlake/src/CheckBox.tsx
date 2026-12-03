import type { Children, SpaElement } from "@atom.io/spa"

import css from "./CheckBox.module.css"

/**
 * A square box with a three-pixel outline. Its label sits to the right.
 *
 * `defaultChecked` says how it starts and then leaves it to the person.
 * `checked` makes it yours to drive: it stays as `checked` says, so keep the
 * value in an atom and update it from `onChange`.
 */
export function CheckBox(props: {
	children?: Children
	name?: string
	checked?: boolean
	defaultChecked?: boolean
	disabled?: boolean
	onChange?: (checked: boolean) => void
}): SpaElement {
	return (
		<check-box class={css.class}>
			<label>
				<input
					type="checkbox"
					name={props.name}
					checked={props.checked}
					defaultChecked={props.defaultChecked}
					disabled={props.disabled}
					onChange={(event) => props.onChange?.(event.currentTarget.checked)}
				/>
				<check-mark />
				<span>{props.children}</span>
			</label>
		</check-box>
	)
}
