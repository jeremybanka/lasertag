import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup } from "@atom.io/spa"

import { sideways } from "../foundations/keys.ts"
import { WheelReader, wheelTravel } from "../foundations/wheel.ts"
import { hoverSky } from "../hover-sky.ts"
import css from "./FormSlider.module.css"

/** How far fingers go on a trackpad to carry it from end to end. */
const TRAVEL = 240

/**
 * The slider at a desk: the same track that fills with the accent color,
 * thin, with its value printed beside it as a figure. A pointer can be more
 * exact than a thumb, and the wheel more exact again: over the slider one
 * notch is one step, and a mark says so. Fingers on a trackpad carry it, as
 * far as they go. Left and right step it from the keys.
 */
export function FormSlider(
	props: ForwardableProps<{
		name?: string
		label: string
		min?: number
		max?: number
		step?: number
		unit?: string
		value: number
		onChange: (value: number) => void
		disabled?: boolean
	}>,
): SpaElement {
	const min = (): number => props.min ?? 0
	const max = (): number => props.max ?? 100
	const step = (): number => props.step ?? 1
	let slider: HTMLElement | null = null
	const wheel = new WheelReader()

	const nudge = (steps: number): void => {
		props.onChange(
			Math.min(Math.max(props.value + steps * step(), min()), max()),
		)
	}
	const onWheel = (event: WheelEvent): void => {
		if (props.disabled) return
		event.preventDefault()
		const { delta, sideways: across } = wheelTravel(event)
		if (delta === 0) return
		wheel.hear(event)
		// Up is more, though the wheel counts it as less.
		wheel.carry(
			across ? delta : -delta,
			(TRAVEL * step()) / (max() - min()),
			nudge,
		)
	}
	onCleanup(() => {
		wheel.reset()
		slider?.removeEventListener(`wheel`, onWheel)
	})

	return (
		<form-slider
			class={css.class}
			{...hoverSky}
			ref={(element) => {
				slider?.removeEventListener(`wheel`, onWheel)
				slider = element
				// Not passive: the wheel moves the slider, not the page.
				element?.addEventListener(`wheel`, onWheel, { passive: false })
			}}
		>
			<slider-well>
				<slider-sky data-opens="" />
				<input
					type="range"
					data-stop=""
					name={props.name}
					aria-label={props.label}
					disabled={props.disabled}
					min={min()}
					max={max()}
					step={step()}
					value={props.value}
					style={{
						"--fill": `${(((props.value - min()) / (max() - min())) * 100).toFixed(2)}%`,
					}}
					onInput={(event) => {
						props.onChange(event.currentTarget.valueAsNumber)
					}}
					onKeyDown={(event) => {
						const turn = sideways(event, `desk`)
						if (turn === undefined) return
						event.preventDefault()
						nudge(turn)
					}}
				/>
			</slider-well>
			<output>
				{props.value}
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
