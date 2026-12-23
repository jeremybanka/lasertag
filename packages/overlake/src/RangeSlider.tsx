import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { hoverSky } from "./hover-sky.ts"
import css from "./RangeSlider.module.css"

function share(value: number, min: number, max: number): string {
	const span = max - min
	const ratio = span > 0 ? (value - min) / span : 0
	return `${(Math.min(Math.max(ratio, 0), 1) * 100).toFixed(2)}%`
}

/** Bring the fill up to wherever the handle now is. */
function paint(input: HTMLInputElement): void {
	const min = input.min === `` ? 0 : Number(input.min)
	const max = input.max === `` ? 100 : Number(input.max)
	input.style.setProperty(`--fill`, share(input.valueAsNumber, min, max))
}

/**
 * A slider with no knob to speak of: a thick track that fills with the accent
 * color up to a thin block marking the value.
 *
 * `defaultValue` says where the slider starts and then leaves it to the
 * person. `value` makes it yours to drive: it stays where `value` says, so
 * keep the value in an atom and update it from `onInput`.
 */
export function RangeSlider(
	props: ForwardableProps<{
		header?: string
		name?: string
		min?: number
		max?: number
		step?: number
		value?: number
		defaultValue?: number
		disabled?: boolean
		onInput?: (value: number) => void
	}>,
): SpaElement {
	const min = (): number => props.min ?? 0
	const max = (): number => props.max ?? 100
	const start = (): number =>
		props.value ?? props.defaultValue ?? (min() + max()) / 2
	return (
		<range-slider
			class={css.class}
			data-disabled={props.disabled ? `` : undefined}
		>
			<label {...hoverSky}>
				{props.header ? <span>{props.header}</span> : null}
				<slider-well>
					<slider-sky data-opens="" />
					<input
						type="range"
						name={props.name}
						min={min()}
						max={max()}
						step={props.step}
						value={props.value}
						defaultValue={props.defaultValue}
						disabled={props.disabled}
						style={{ "--fill": share(start(), min(), max()) }}
						onInput={(event) => {
							const input = event.currentTarget
							props.onInput?.(input.valueAsNumber)
							// A driven slider's fill follows `value`, through `style` above.
							// Left to the person, only the handle knows where it is.
							if (props.value === undefined) paint(input)
						}}
					/>
				</slider-well>
			</label>
		</range-slider>
	)
}
