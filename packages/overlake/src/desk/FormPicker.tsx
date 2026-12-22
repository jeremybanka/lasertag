import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { CapabilityBoundary } from "@atom.io/spa/capability-boundary"

import { FLOATING } from "./floating.ts"
import css from "./FormPicker.module.css"
import { PickerInput } from "./PickerInput.tsx"

/**
 * A choice of one from many. On a phone a long list takes over the screen
 * and is scrolled with a thumb. At a desk the field is typed in: every
 * letter narrows the list, up and down move through what is left, and Enter
 * takes the lit one. The pointer lights what it passes over, as it moves the
 * cursor everywhere on the desk. The list hangs under the field and covers
 * what is there, because it is gone again in a moment. The lit item is
 * announced, though the keys stay in the field.
 *
 * This is the desk's long list picker.
 */
export function FormPicker(
	props: ForwardableProps<{
		name?: string
		label: string
		items: readonly string[]
		/** Which is chosen. */
		value: string
		onChange: (item: string) => void
		disabled?: boolean
	}>,
): SpaElement {
	return (
		<form-picker class={css.class}>
			<CapabilityBoundary capabilities={FLOATING}>
				<PickerInput
					name={props.name}
					label={props.label}
					items={props.items}
					value={props.value}
					onChange={props.onChange}
					disabled={props.disabled}
				/>
			</CapabilityBoundary>
		</form-picker>
	)
}
