import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { sideways } from "../foundations/keys.ts"
import { hoverSky } from "../hover-sky.ts"
import css from "./FormSwitch.module.css"

/**
 * The toggle switch at a desk: the same track and thumb at half the size,
 * with the word for its state beside it. Space flips it; left and right put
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
			<label {...hoverSky}>
				<input
					type="checkbox"
					role="switch"
					data-stop=""
					name={props.name}
					aria-label={props.label}
					disabled={props.disabled}
					checked={props.value}
					onChange={(event) => {
						props.onChange(event.currentTarget.checked)
					}}
					onKeyDown={(event) => {
						// Off to the left and on to the right.
						const way = sideways(event, `desk`)
						if (way === undefined) return
						event.preventDefault()
						props.onChange(way === 1)
					}}
				/>
				<switch-track data-opens="">
					<switch-thumb />
				</switch-track>
				<b>{props.value ? `on` : `off`}</b>
			</label>
		</form-switch>
	)
}
