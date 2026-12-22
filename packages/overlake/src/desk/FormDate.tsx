import type { SpaElement } from "@atom.io/spa"
import { CapabilityBoundary } from "@atom.io/spa/capability-boundary"

import { FLOATING } from "./floating.ts"
import css from "./FormDate.module.css"
import { DateInput } from "./DateInput.tsx"

/**
 * A date at a desk. The phone's picker has wheels because a thumb can spin
 * them and cannot type; a desk has ten digit keys and a pointer, so here the
 * date is written out and the month is laid out flat.
 *
 * - **Typing.** The field holds the date the way it sorts, year first. Type
 *   eight digits and that is the date; there is nothing to tab between.
 * - **Walking.** With the calendar out, WASD, HJKL and the arrows walk it: a
 *   day sideways, a week up or down. Q and E turn the month, as they turn a
 *   pivot, and with Shift the year. T is today.
 * - **Pointing.** Click a day to take it. The wheel turns the month.
 *
 * Enter or a click opens the calendar and Escape puts it away. Closed, the
 * field is one row of the form like any other.
 */
export function FormDate(props: {
	label: string
	/** The date, as `2026-12-04`. With none, it starts from today. */
	value: string
	onChange: (date: string) => void
}): SpaElement {
	return (
		<form-date class={css.class}>
			<CapabilityBoundary capabilities={FLOATING}>
				<DateInput
					label={props.label}
					value={props.value}
					onChange={props.onChange}
				/>
			</CapabilityBoundary>
		</form-date>
	)
}
