import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"

import { formNumberAtoms } from "./form-state.ts"
import css from "./FormSlider.module.css"

/** Down to the left and up to the right, under either hand. */
const TURNS: Record<string, -1 | 1> = { h: -1, a: -1, l: 1, d: 1 }

/**
 * The slider at a desk: the same track that fills with the accent color,
 * thin, with its value printed beside it as a figure. A pointer can be more
 * exact than a thumb, and the wheel more exact again: over the slider one
 * notch is one step, and a mark says so. Left and right step it from the
 * keys.
 */
export function FormSlider(props: {
	name: string
	label: string
	min?: number
	max?: number
	step?: number
	unit?: string
	/** Where it stands, where the form does not keep it. */
	value?: number
	onChange?: (value: number) => void
}): SpaElement {
	const getKept = useGetter(formNumberAtoms, props.name)
	const keep = useSetter(formNumberAtoms, props.name)
	const getValue = (): number => props.value ?? getKept()
	const setValue = (value: number): void => {
		if (props.onChange) props.onChange(value)
		else keep(value)
	}
	const min = props.min ?? 0
	const max = props.max ?? 100
	const step = props.step ?? 1
	let slider: HTMLElement | null = null

	const nudge = (steps: number): void => {
		setValue(Math.min(Math.max(getValue() + steps * step, min), max))
	}
	const onWheel = (event: WheelEvent): void => {
		event.preventDefault()
		const travel =
			Math.abs(event.deltaX) > Math.abs(event.deltaY)
				? event.deltaX
				: -event.deltaY
		if (travel !== 0) nudge(travel > 0 ? 1 : -1)
	}
	onCleanup(() => {
		slider?.removeEventListener(`wheel`, onWheel)
	})

	return (
		<form-slider
			class={css.class}
			ref={(element) => {
				slider?.removeEventListener(`wheel`, onWheel)
				slider = element
				// Not passive: the wheel moves the slider, not the page.
				element?.addEventListener(`wheel`, onWheel, { passive: false })
			}}
		>
			<input
				type="range"
				data-stop=""
				name={props.name}
				aria-label={props.label}
				min={min}
				max={max}
				step={step}
				value={getValue()}
				style={{
					"--fill": `${(((getValue() - min) / (max - min)) * 100).toFixed(2)}%`,
				}}
				onInput={(event) => {
					setValue(event.currentTarget.valueAsNumber)
				}}
				onKeyDown={(event) => {
					const turn = TURNS[event.key.toLowerCase()]
					if (turn === undefined) return
					event.preventDefault()
					nudge(turn)
				}}
			/>
			<output>
				{getValue()}
				{props.unit ? ` ${props.unit}` : ``}
			</output>
			<wheel-hint aria-hidden="true">
				<svg viewBox="0 0 26 26">
					<path d="M9 3h8v20H9zM13 7v5M5 9l-4 4 4 4M21 9l4 4-4 4" />
				</svg>
			</wheel-hint>
		</form-slider>
	)
}
