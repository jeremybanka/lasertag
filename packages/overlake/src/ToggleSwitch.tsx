import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { hoverSky } from "./hover-sky.ts"
import css from "./ToggleSwitch.module.css"

/**
 * A setting that is on or off. The header names the setting, the large word
 * beneath it states its value, and the switch fills with the accent color
 * when on.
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
			<label {...hoverSky}>
				<small>{props.header}</small>
				<input
					type="checkbox"
					role="switch"
					name={props.name}
					checked={props.checked}
					defaultChecked={props.defaultChecked}
					disabled={props.disabled}
					onChange={(event) => props.onChange?.(event.currentTarget.checked)}
				/>
				<switch-track data-opens="">
					<switch-thumb />
				</switch-track>
				<b data-when="on">{props.onLabel ?? `On`}</b>
				<b data-when="off">{props.offLabel ?? `Off`}</b>
			</label>
		</toggle-switch>
	)
}
