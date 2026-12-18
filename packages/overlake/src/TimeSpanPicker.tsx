import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { wrap } from "./dates.ts"
import { LoopingSelector } from "./LoopingSelector.tsx"
import { PickerField } from "./PickerField.tsx"
import { PickerPage } from "./PickerPage.tsx"
import type { TimeSpanDraft } from "./state/time-span-picker.ts"
import {
	spanDraftOf,
	spanOf,
	spokenSpan,
	timeSpanPickerAtoms,
} from "./state/time-span-picker.ts"
import css from "./TimeSpanPicker.module.css"

function two(value: number): string {
	return String(value).padStart(2, `0`)
}

/**
 * A length of time, such as a timer's or a snooze's: a slab showing the length
 * as a clock writes it, `5:30`, that opens a page with wheels for the hours,
 * the minutes and the seconds. A tick keeps the length and a cross leaves the
 * old one.
 *
 * The length is held in `timeSpanPickerAtoms` in whole seconds, under `name`
 * if the picker has one. `seconds={false}` leaves the seconds wheel off.
 * `defaultValue` is what it shows until a length is chosen.
 */
export function TimeSpanPicker(
	props: ForwardableProps<{
		header?: string
		name?: string
		defaultValue?: number
		seconds?: boolean
		disabled?: boolean
		onChange?: (seconds: number) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getPicker = useGetter(timeSpanPickerAtoms, key)
	const setPicker = useSetter(timeSpanPickerAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(timeSpanPickerAtoms, key)
		})
	}
	const withSeconds = (): boolean => props.seconds ?? true
	const shown = (): number => getPicker().value ?? props.defaultValue ?? 0

	const turn =
		(wheel: keyof TimeSpanDraft) =>
		(steps: number): void => {
			setPicker((state) => ({
				...state,
				draft: { ...state.draft, [wheel]: state.draft[wheel] + steps },
			}))
		}
	const keep = (): void => {
		const draft = getPicker().draft
		const value = spanOf(withSeconds() ? draft : { ...draft, secondTurn: 0 })
		const changed = value !== getPicker().value
		setPicker((state) => ({ ...state, open: false, value }))
		if (changed) props.onChange?.(value)
	}
	const leave = (): void => {
		setPicker((state) => (state.open ? { ...state, open: false } : state))
	}

	return (
		<time-span-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
		>
			<PickerField
				header={props.header}
				text={spokenSpan(shown(), withSeconds())}
				open={getPicker().open}
				disabled={props.disabled}
				onOpen={() => {
					setPicker((state) => ({
						...state,
						open: true,
						draft: spanDraftOf(shown()),
					}))
				}}
			/>
			<PickerPage
				open={getPicker().open}
				heading="choose duration"
				label="Choose duration"
				onKeep={keep}
				onLeave={leave}
			>
				<LoopingSelector
					label="Hours"
					position={() => getPicker().draft.hourTurn}
					figure={(position) => String(wrap(position, 24))}
					caption={(position) => (wrap(position, 24) === 1 ? `hour` : `hours`)}
					onTurn={turn(`hourTurn`)}
				/>
				<LoopingSelector
					label="Minutes"
					position={() => getPicker().draft.minuteTurn}
					figure={(position) => two(wrap(position, 60))}
					caption={(position) =>
						wrap(position, 60) === 1 ? `minute` : `minutes`
					}
					onTurn={turn(`minuteTurn`)}
				/>
				{withSeconds() ? (
					<LoopingSelector
						label="Seconds"
						position={() => getPicker().draft.secondTurn}
						figure={(position) => two(wrap(position, 60))}
						caption={(position) =>
							wrap(position, 60) === 1 ? `second` : `seconds`
						}
						onTurn={turn(`secondTurn`)}
					/>
				) : null}
			</PickerPage>
		</time-span-picker>
	)
}
