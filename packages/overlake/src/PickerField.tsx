import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import { NoiseGrain } from "./NoiseGrain.tsx"
import css from "./PickerField.module.css"

/**
 * The folded face of a picker that opens a page: a text box that cannot be
 * typed in, showing what was chosen in words, with its header above it. A
 * touch opens the page; when the page closes, the focus comes back here.
 *
 * `DatePicker`, `TimePicker`, `TimeSpanPicker`, `RecurringDaysPicker` and a
 * `ListPicker` with a page of its own all wear it.
 */
export function PickerField(
	props: ForwardableProps<{
		text: string
		open: boolean
		header?: string
		disabled?: boolean
		opens?: `dialog` | `listbox`
		onOpen: () => void
	}>,
): SpaElement {
	let field: HTMLButtonElement | null = null
	onCommit(
		() => props.open,
		(open, was) => {
			if (!open && was) {
				// After this commit, once the page has let the rest of the page go.
				queueMicrotask(() => {
					field?.focus({ preventScroll: true })
				})
			}
		},
	)
	return (
		<picker-field
			class={css.class}
			data-disabled={props.disabled ? `` : undefined}
		>
			{props.header ? <small>{props.header}</small> : null}
			<button
				type="button"
				data-content=""
				aria-haspopup={props.opens ?? `dialog`}
				aria-expanded={props.open}
				disabled={props.disabled}
				ref={(element) => {
					field = element
				}}
				onClick={() => {
					props.onOpen()
				}}
			>
				<NoiseGrain />
				<span>{props.text}</span>
			</button>
		</picker-field>
	)
}
