import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { goOnAround, switchPress } from "./switch-press.ts"
import { SwitchMark } from "./SwitchMark.tsx"
import css from "./ToggleSwitch.module.css"

/**
 * A setting that is on or off. The header names the setting, the large word
 * beneath it states its value. The switch is four corners around a cross. When
 * it is on it stands on its corner, the corners have joined, and the cross has
 * filled out in the accent color. Every press turns it the same way.
 *
 * `defaultChecked` says how it starts and then leaves it to the person.
 * `checked` makes it yours to drive: it stays as `checked` says, so keep the
 * value in an atom and update it from `onChange`.
 */
export function ToggleSwitch(
	props: ForwardableProps<{
		header: string
		name?: string
		checked?: boolean
		defaultChecked?: boolean
		disabled?: boolean
		onLabel?: string
		offLabel?: string
		onChange?: (checked: boolean) => void
	}>,
): SpaElement {
	return (
		<toggle-switch
			class={css.class}
			data-disabled={props.disabled ? `` : undefined}
		>
			<label {...switchPress}>
				<small>{props.header}</small>
				<input
					type="checkbox"
					role="switch"
					name={props.name}
					checked={props.checked}
					defaultChecked={props.defaultChecked}
					disabled={props.disabled}
					onChange={(event) => {
						if (!event.currentTarget.checked) goOnAround(event.currentTarget)
						props.onChange?.(event.currentTarget.checked)
					}}
				/>
				<switch-body>
					<SwitchMark />
				</switch-body>
				<b data-when="on">{props.onLabel ?? `On`}</b>
				<b data-when="off">{props.offLabel ?? `Off`}</b>
			</label>
		</toggle-switch>
	)
}
