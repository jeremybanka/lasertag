import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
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
import { IconButton } from "./IconButton.tsx"
import { LoopingSelector } from "./LoopingSelector.tsx"
import {
	dateOf,
	datePickerAtoms,
	draftOf,
	FIRST_YEAR,
	LAST_YEAR,
	turnDraft,
} from "./state/date-picker.ts"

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
export function DatePicker(props: {
	header?: string
	name?: string
	defaultValue?: string
	disabled?: boolean
	onChange?: (value: string) => void
}): SpaElement {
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
	let field: HTMLButtonElement | null = null
	let page: HTMLElement | null = null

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

	onCommit(
		() => getPicker().open,
		(open, was) => {
			if (open) page?.querySelector(`ol`)?.focus({ preventScroll: true })
			else if (was) field?.focus({ preventScroll: true })
		},
	)

	return (
		<date-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
		>
			{props.header ? <small>{props.header}</small> : null}
			<button
				type="button"
				aria-haspopup="dialog"
				aria-expanded={getPicker().open}
				disabled={props.disabled}
				ref={(element) => {
					field = element
				}}
				onClick={() => {
					setPicker((now) => ({ ...now, open: true, draft: draftOf(shown()) }))
				}}
			>
				{spoken(shown())}
			</button>
			<date-page
				role="dialog"
				aria-modal="true"
				aria-label="Choose date"
				ref={(element) => {
					page = element
				}}
				onKeyDown={(event) => {
					if (event.key === `Enter`) keep()
					else if (event.key === `Escape`) leave()
					else if (event.key === `ArrowLeft` || event.key === `ArrowRight`) {
						// Left and right go from wheel to wheel.
						const wheels = [...event.currentTarget.querySelectorAll(`ol`)]
						const at = wheels.findIndex((wheel) => wheel.matches(`:focus`))
						const next = at + (event.key === `ArrowRight` ? 1 : -1)
						wheels[next]?.focus({ preventScroll: true })
					} else return
					event.preventDefault()
				}}
			>
				<header>choose date</header>
				<main>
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
				</main>
				<footer>
					<IconButton icon="check" label="done" onClick={keep} />
					<IconButton icon="close" label="cancel" onClick={leave} />
				</footer>
			</date-page>
		</date-picker>
	)
}
