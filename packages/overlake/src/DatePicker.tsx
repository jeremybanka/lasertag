import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./DatePicker.module.css"
import type { CalendarDate } from "./dates.ts"
import {
	daysInMonth,
	fromIso,
	MONTH_NAMES,
	todayDate,
	toIso,
	WEEKDAY_NAMES,
	weekdayOf,
	wrap,
} from "./dates.ts"
import { LoopingSelector } from "./LoopingSelector.tsx"
import { PickerField } from "./PickerField.tsx"
import {
	dateOf,
	datePickerAtoms,
	draftOf,
	FIRST_YEAR,
	LAST_YEAR,
	turnDraft,
} from "./state/date-picker.ts"
import { PickerPage } from "./PickerPage.tsx"

function two(value: number): string {
	return String(value).padStart(2, `0`)
}

function spoken(date: CalendarDate): string {
	return `${date.day} ${MONTH_NAMES[date.month - 1]} ${date.year}`
}

/**
 * A date. Folded, it is a slab showing the date in words. Touched, it opens
 * a page of its own with three wheels, for the month, the day and the year,
 * each of which goes around forever. A tick keeps the date on the wheels and
 * a cross leaves the old one.
 *
 * It is made for a thumb: there is nothing to type and nothing small to hit.
 * The page fills whatever contains it, which on a phone is the screen.
 *
 * The date is held in `datePickerAtoms` as `2026-12-04`, under `name` if the
 * picker has one. `defaultValue` is what it shows until a date is chosen,
 * and today if that is left out.
 */
export function DatePicker(
	props: ForwardableProps<{
		header?: string
		name?: string
		defaultValue?: string
		disabled?: boolean
		onChange?: (value: string) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getPicker = useGetter(datePickerAtoms, key)
	const setPicker = useSetter(datePickerAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(datePickerAtoms, key)
		})
	}

	const shown = (): CalendarDate =>
		fromIso(getPicker().value) ??
		fromIso(props.defaultValue ?? ``) ??
		todayDate()
	const draft = (): CalendarDate => dateOf(getPicker().draft)
	const days = (): number => daysInMonth(draft().year, draft().month)
	const turn =
		(wheel: `day` | `month` | `year`) =>
		(steps: number): void => {
			setPicker((now) => ({
				...now,
				draft: turnDraft(now.draft, wheel, steps),
			}))
		}
	const keep = (): void => {
		const value = toIso(draft())
		const changed = value !== getPicker().value
		setPicker((now) => ({ ...now, open: false, value }))
		if (changed) props.onChange?.(value)
	}
	const leave = (): void => {
		setPicker((now) => (now.open ? { ...now, open: false } : now))
	}

	return (
		<date-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
		>
			<PickerField
				header={props.header}
				text={spoken(shown())}
				open={getPicker().open}
				disabled={props.disabled}
				onOpen={() => {
					setPicker((now) => ({ ...now, open: true, draft: draftOf(shown()) }))
				}}
			/>
			<PickerPage
				open={getPicker().open}
				heading="choose date"
				label="Choose date"
				onKeep={keep}
				onLeave={leave}
			>
				<LoopingSelector
					label="Month"
					position={() => getPicker().draft.monthTurn}
					figure={(position) => two(wrap(position, 12) + 1)}
					caption={(position) => MONTH_NAMES[wrap(position, 12)] ?? ``}
					onTurn={turn(`month`)}
				/>
				<LoopingSelector
					label="Day"
					position={() => getPicker().draft.dayTurn}
					figure={(position) => two(wrap(position, days()) + 1)}
					caption={(position) =>
						WEEKDAY_NAMES[
							weekdayOf({ ...draft(), day: wrap(position, days()) + 1 })
						] ?? ``
					}
					onTurn={turn(`day`)}
				/>
				<LoopingSelector
					label="Year"
					position={() => getPicker().draft.year}
					figure={(position) =>
						position < FIRST_YEAR || position > LAST_YEAR
							? ``
							: String(position)
					}
					onTurn={turn(`year`)}
				/>
			</PickerPage>
		</date-picker>
	)
}
