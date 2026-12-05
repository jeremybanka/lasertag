import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { wrap } from "./dates.ts"
import { LoopingSelector } from "./LoopingSelector.tsx"
import type { ClockFace, ClockTime } from "./state/time-picker.ts"
import {
	fromClock,
	localClockFace,
	spokenTime,
	timeDraftOf,
	timeOf,
	timePickerAtoms,
	toClock,
	twelve,
} from "./state/time-picker.ts"
import css from "./TimePicker.module.css"
import { WheelPage } from "./WheelPage.tsx"

function two(value: number): string {
	return String(value).padStart(2, `0`)
}

function now(): ClockTime {
	const date = new Date()
	return { hour: date.getHours(), minute: date.getMinutes() }
}

/**
 * A time of day. Folded, it is a slab showing the time as it is said.
 * Touched, it opens a page of its own with a wheel for the hour and a wheel
 * for the minute, each of which goes around forever, and on a 12-hour clock
 * a third with AM and PM on it. A tick keeps the time and a cross leaves the
 * old one.
 *
 * The time is held in `timePickerAtoms` as `18:30`, under `name` if the
 * picker has one, whatever clock it is shown on. `clock` is 12 or 24, and
 * the one the person's locale keeps if it is left out. `defaultValue` is
 * what it shows until a time is chosen, and now if that is left out.
 */
export function TimePicker(props: {
	header?: string
	name?: string
	defaultValue?: string
	clock?: ClockFace
	disabled?: boolean
	onChange?: (value: string) => void
}): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getPicker = useGetter(timePickerAtoms, key)
	const setPicker = useSetter(timePickerAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(timePickerAtoms, key)
		})
	}
	let field: HTMLButtonElement | null = null
	const face = (): ClockFace => props.clock ?? localClockFace()

	const shown = (): ClockTime =>
		fromClock(getPicker().value) ?? fromClock(props.defaultValue ?? ``) ?? now()
	const keep = (): void => {
		const value = toClock(timeOf(getPicker().draft, face()))
		const changed = value !== getPicker().value
		setPicker((state) => ({ ...state, open: false, value }))
		if (changed) props.onChange?.(value)
	}
	const leave = (): void => {
		setPicker((state) => (state.open ? { ...state, open: false } : state))
	}

	onCommit(
		() => getPicker().open,
		(open, was) => {
			if (!open && was) field?.focus({ preventScroll: true })
		},
	)

	return (
		<time-picker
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
					setPicker((state) => ({
						...state,
						open: true,
						draft: timeDraftOf(shown(), face()),
					}))
				}}
			>
				{spokenTime(shown(), face())}
			</button>
			<WheelPage
				open={getPicker().open}
				heading="choose time"
				label="Choose time"
				onKeep={keep}
				onLeave={leave}
			>
				<LoopingSelector
					label="Hour"
					position={() => getPicker().draft.hourTurn}
					figure={(position) =>
						face() === 24
							? two(wrap(position, 24))
							: String(twelve(wrap(position, 12)))
					}
					onTurn={(steps) => {
						setPicker((state) => ({
							...state,
							draft: { ...state.draft, hourTurn: state.draft.hourTurn + steps },
						}))
					}}
				/>
				<LoopingSelector
					label="Minute"
					position={() => getPicker().draft.minuteTurn}
					figure={(position) => two(wrap(position, 60))}
					onTurn={(steps) => {
						setPicker((state) => ({
							...state,
							draft: {
								...state.draft,
								minuteTurn: state.draft.minuteTurn + steps,
							},
						}))
					}}
				/>
				{face() === 12 ? (
					<LoopingSelector
						label="Half of the day"
						position={() => getPicker().draft.half}
						figure={(position) =>
							position === 0 ? `AM` : position === 1 ? `PM` : ``
						}
						onTurn={(steps) => {
							setPicker((state) => ({
								...state,
								draft: {
									...state.draft,
									half: state.draft.half + steps > 0 ? 1 : 0,
								},
							}))
						}}
					/>
				) : null}
			</WheelPage>
		</time-picker>
	)
}
