import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { sideways } from "../foundations/keys.ts"
import { goOnAround, switchPress } from "../switch-press.ts"
import { SwitchMark } from "../SwitchMark.tsx"
import css from "./FormSwitch.module.css"

/**
 * The toggle switch at a desk: the same mark at half the size, with the
 * word for its state beside it. Space flips it; left and right put
 * it where they say.
 */
export function FormSwitch(
	props: ForwardableProps<{
		name?: string
		label: string
		value: boolean
		onChange: (value: boolean) => void
		disabled?: boolean
	}>,
): SpaElement {
	return (
		<form-switch class={css.class}>
			<label {...switchPress}>
				<input
					type="checkbox"
					role="switch"
					data-stop=""
					name={props.name}
					aria-label={props.label}
					disabled={props.disabled}
					checked={props.value}
					onChange={(event) => {
						if (!event.currentTarget.checked) goOnAround(event.currentTarget)
						props.onChange(event.currentTarget.checked)
					}}
					onKeyDown={(event) => {
						// Off to the left and on to the right.
						const way = sideways(event, `desk`)
						if (way === undefined) return
						event.preventDefault()
						if (way !== 1 && props.value) goOnAround(event.currentTarget)
						props.onChange(way === 1)
					}}
				/>
				<switch-body>
					<SwitchMark />
				</switch-body>
				<b>{props.value ? `on` : `off`}</b>
			</label>
		</form-switch>
	)
}
