import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { sideways } from "../foundations/keys.ts"
import type { DragOptions } from "../foundations/press.ts"
import { drag } from "../foundations/press.ts"
import type { Binding } from "../foundations/surface.ts"
import { numberDraftAtoms } from "../state/desk.ts"
import css from "./FormNumber.module.css"
import { reckon } from "./reckon.ts"

/**
 * Down to the left and up to the right, under either hand. The arrows to the
 * sides are not among them: they go through the figure as it is typed.
 */
function turnOf(event: KeyboardEvent): -1 | 1 | undefined {
	return event.key.length === 1 ? sideways(event, `desk`) : undefined
}

/** The most and the least pixels a pointer goes for one step. */
const FAR = 6
const NEAR = 1
/** How far a pointer goes from the least to the most, where it can. */
const TRAVEL = 240

/**
 * A number at a desk. Press it and type, and a short sum will do: `720/3`.
 * Up and down step it, ten at a time with Shift, and so do A and D (or H
 * and L), as they turn every other control. Drag across it and it runs
 * up and down under the pointer, for when the number matters less than what
 * it does to the picture.
 *
 * `onChange` hears every value on the way. `onSettle` hears when the hand is
 * done, which is where a step of a history ends.
 */
export function FormNumber(
	props: ForwardableProps<{
		label: string
		/** For a test, and for the browser to know it by. */
		name?: string
		/** A letter or a short word inside the box, ahead of the figure. */
		mark?: string
		unit?: string
		/** The least it can be. Without one there is no least. */
		min?: number
		/** The most it can be. Without one there is no most. */
		max?: number
		/** How far one step goes. What is typed need not be a whole step. */
		step?: number
		/** How many decimals are kept: as many as the step has, up to one. */
		places?: number
		value: number
		onChange: (value: number) => void
		onSettle?: () => void
	}>,
): SpaElement {
	const id = useId()
	const getDraft = useGetter(numberDraftAtoms, id)
	const setDraft = useSetter(numberDraftAtoms, id)
	const dispose = useDisposal()
	let box: HTMLElement | null = null
	let field: HTMLInputElement | null = null
	let dragged: Binding<DragOptions> | undefined
	/** What it was when the hand came to it. */
	let before = 0

	const min = (): number => props.min ?? -Infinity
	const max = (): number => props.max ?? Infinity
	const step = (): number => props.step ?? 1
	const places = (): number =>
		props.places ?? (Number.isInteger(step()) ? 0 : 1)
	const change = (value: number): void => {
		const next = Number(
			Math.min(Math.max(value, min()), max()).toFixed(places()),
		)
		if (next !== props.value) props.onChange(next)
	}
	/** To the whole step nearest a value, for whatever steps and not types. */
	const stepTo = (value: number): void => {
		change(Math.round(value / step()) * step())
	}
	/** How far there is to drag: from nothing, or for a hundred steps, if it does not say. */
	const range = (): number => {
		const least = props.min ?? 0
		return (props.max ?? least + 100 * step()) - least
	}
	const pace = (): number =>
		Math.min(Math.max((TRAVEL * step()) / range(), NEAR), FAR)
	const typing = (): boolean =>
		field !== null && document.activeElement === field

	const dragging = (): DragOptions => ({
		surface: `desk`,
		axis: `x`,
		enabled: () => !typing(),
		onStart: () => {
			before = props.value
		},
		onMove: ({ dx }, event) => {
			const steps = (dx / pace()) * (event?.shiftKey ? 10 : 1)
			stepTo(before + Math.trunc(steps) * step())
		},
		onEnd: () => props.onSettle?.(),
		onCancel: () => props.onSettle?.(),
	})
	onCleanup(() => {
		dragged?.dispose()
		dispose(numberDraftAtoms, id)
	})

	return (
		<form-number
			class={css.class}
			ref={(element) => {
				if (element === box) return
				dragged?.dispose()
				box = element
				dragged = element === null ? undefined : drag(element, dragging())
			}}
			onClick={() => {
				if (!typing()) field?.focus()
			}}
		>
			{props.mark === undefined ? null : (
				<span aria-hidden="true">{props.mark}</span>
			)}
			<input
				type="text"
				inputmode="decimal"
				role="spinbutton"
				data-stop=""
				name={props.name}
				aria-label={props.label}
				aria-valuemin={props.min}
				aria-valuemax={props.max}
				aria-valuenow={props.value}
				autocomplete="off"
				value={getDraft() ?? props.value.toFixed(places())}
				ref={(element) => {
					field = element
				}}
				onFocus={(event) => {
					before = props.value
					event.currentTarget.select()
				}}
				onInput={(event) => {
					const text = event.currentTarget.value
					setDraft(text)
					const value = reckon(text)
					if (value !== undefined && value >= min() && value <= max()) {
						change(value)
					}
				}}
				onBlur={() => {
					const value = reckon(getDraft() ?? ``)
					if (value !== undefined) change(value)
					setDraft(undefined)
					props.onSettle?.()
				}}
				onKeyDown={(event) => {
					const turn = turnOf(event)
					if (event.key === `Enter`) {
						const value = reckon(event.currentTarget.value)
						if (value !== undefined) change(value)
						setDraft(undefined)
						props.onSettle?.()
						event.currentTarget.select()
					} else if (event.key === `Escape`) {
						change(before)
						setDraft(undefined)
						event.currentTarget.blur()
					} else if (event.key === `ArrowUp` || event.key === `ArrowDown`) {
						event.preventDefault()
						const way = event.key === `ArrowUp` ? 1 : -1
						setDraft(undefined)
						stepTo(props.value + way * step() * (event.shiftKey ? 10 : 1))
					} else if (turn !== undefined) {
						event.preventDefault()
						setDraft(undefined)
						stepTo(props.value + turn * step() * (event.shiftKey ? 10 : 1))
					}
				}}
				onKeyUp={(event) => {
					if (event.key.startsWith(`Arrow`) || turnOf(event) !== undefined)
						props.onSettle?.()
				}}
			/>
			{props.unit === undefined ? null : (
				<small aria-hidden="true">{props.unit}</small>
			)}
		</form-number>
	)
}
