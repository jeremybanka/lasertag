import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { formFlagAtoms } from "./form-state.ts"
import css from "./FormSwitch.module.css"

/** Off to the left and on to the right, under either hand or on the arrows. */
const SETS: Record<string, boolean> = {
	ArrowLeft: false,
	h: false,
	a: false,
	ArrowRight: true,
	l: true,
	d: true,
}

/**
 * The toggle switch at a desk: the same track and thumb at half the size,
 * with the word for its state beside it. Space flips it; left and right put
 * it where they say.
 */
export function FormSwitch(props: {
	name: string
	label: string
	disabled?: boolean
}): SpaElement {
	const isOn = useGetter(formFlagAtoms, props.name)
	const setOn = useSetter(formFlagAtoms, props.name)
	return (
		<form-switch class={css.class}>
			<label>
				<input
					type="checkbox"
					role="switch"
					data-stop=""
					name={props.name}
					aria-label={props.label}
					disabled={props.disabled}
					checked={isOn()}
					onChange={(event) => {
						setOn(event.currentTarget.checked)
					}}
					onKeyDown={(event) => {
						const key =
							event.key.length === 1 ? event.key.toLowerCase() : event.key
						const set = SETS[key]
						if (set === undefined) return
						event.preventDefault()
						setOn(set)
					}}
				/>
				<switch-track>
					<switch-thumb />
				</switch-track>
				<b>{isOn() ? `on` : `off`}</b>
			</label>
		</form-switch>
	)
}
