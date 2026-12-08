import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { CheckBox } from "./CheckBox.tsx"
import { WEEKDAY_NAMES } from "./dates.ts"
import { PickerField } from "./PickerField.tsx"
import { PickerPage } from "./PickerPage.tsx"
import css from "./RecurringDaysPicker.module.css"
import type { Weekday } from "./state/recurring-days.ts"
import {
	inWeekOrder,
	recurringDaysAtoms,
	spokenDays,
	WEEKDAYS,
} from "./state/recurring-days.ts"

/**
 * The days an alarm goes off on. The toolkit's RecurringDaysPicker: a slab
 * that says the days the way the phone's alarms do (`weekdays`, `weekends`,
 * `every day`, `only once`, or `Mon, Wed, Fri`) and opens a page with a check
 * box for each day of the week. A tick keeps the days and a cross leaves the
 * old ones.
 *
 * The days are held in `recurringDaysAtoms` as ISO weekday numbers, 1 for
 * Monday to 7 for Sunday, under `name` if the picker has one.
 */
export function RecurringDaysPicker(
	props: ForwardableProps<{
		header?: string
		name?: string
		defaultValue?: Weekday[]
		disabled?: boolean
		onChange?: (days: Weekday[]) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getPicker = useGetter(recurringDaysAtoms, key)
	const setPicker = useSetter(recurringDaysAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(recurringDaysAtoms, key)
		})
	}
	const shown = (): Weekday[] =>
		inWeekOrder(getPicker().value ?? props.defaultValue ?? [])

	const keep = (): void => {
		const value = inWeekOrder(getPicker().draft)
		const before = shown()
		const changed =
			value.length !== before.length ||
			value.some((day, index) => day !== before[index])
		setPicker((state) => ({ ...state, open: false, value }))
		if (changed) props.onChange?.(value)
	}
	const leave = (): void => {
		setPicker((state) => (state.open ? { ...state, open: false } : state))
	}
	const toggle = (day: Weekday, on: boolean): void => {
		setPicker((state) => ({
			...state,
			draft: on
				? inWeekOrder([...state.draft, day])
				: state.draft.filter((each) => each !== day),
		}))
	}

	return (
		<recurring-days-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
		>
			<PickerField
				header={props.header}
				text={spokenDays(shown())}
				open={getPicker().open}
				disabled={props.disabled}
				onOpen={() => {
					setPicker((state) => ({ ...state, open: true, draft: shown() }))
				}}
			/>
			<PickerPage
				open={getPicker().open}
				heading="choose days"
				label="Choose days"
				form="list"
				onKeep={keep}
				onLeave={leave}
			>
				{WEEKDAYS.map((day) => (
					<CheckBox
						key={day}
						checked={getPicker().draft.includes(day)}
						onChange={(on) => {
							toggle(day, on)
						}}
					>
						{(WEEKDAY_NAMES[day - 1] ?? ``).toLowerCase()}
					</CheckBox>
				))}
			</PickerPage>
		</recurring-days-picker>
	)
}
