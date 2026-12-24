import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { isStill, onBeat } from "./beat.ts"
import { inksOf, sheetOf, wipe } from "./ink.ts"
import css from "./InkSwitch.module.css"
import type { SwitchName } from "./switches.ts"
import { SWITCHES } from "./switches.ts"

/** How long one that shows itself rests between turns, in milliseconds. */
const REST = 2400

/** A real switch, drawn in cells. It turns from wherever it is caught. */
export function InkSwitch(props: {
	look: SwitchName
	header: string
	/** Pixels to a cell. */
	cell: number
	/** How many times life size. */
	scale?: number
	defaultOn?: boolean
	disabled?: boolean
	/** Turns by itself until somebody turns it. */
	shows?: boolean
}): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	let input: HTMLInputElement | null = null
	let stop: (() => void) | undefined
	let isTouched = false
	onMount(() => {
		let on = props.defaultOn ? 1 : 0
		let before = performance.now()
		let turned = before
		let last = ``
		stop = onBeat((now) => {
			if (!canvas || !input) return
			const look = SWITCHES[props.look]
			const scale = props.scale ?? 1
			if (props.shows && !isTouched && !isStill() && now - turned > REST) {
				input.checked = !input.checked
				turned = now
			}
			const goal = input.checked ? 1 : 0
			const by = isStill() ? 1 : (now - before) / look.takes
			before = now
			on = goal > on ? Math.min(goal, on + by) : Math.max(goal, on - by)
			const inks = inksOf(canvas)
			const drawnAs = [
				props.look,
				on,
				props.cell,
				scale,
				...Object.values(inks),
				document.fonts.status,
			].join()
			if (drawnAs === last) return
			last = drawnAs
			// Marks with a middle need an odd number of cells.
			const odd = props.look === `mark` ? 1 : 0
			const across = Math.round((look.width / props.cell - odd) / 2) * 2 + odd
			const down = odd ? across : Math.round(look.height / props.cell)
			const sheet = sheetOf(canvas, across, down, props.cell * scale)
			wipe(sheet)
			look.draw(sheet, on, inks)
		})
	})
	onCleanup(() => stop?.())
	return (
		<ink-switch
			class={css.class}
			data-disabled={props.disabled ? `` : undefined}
			data-large={(props.scale ?? 1) > 1 ? `` : undefined}
			data-speaks={SWITCHES[props.look].speaks ? `` : undefined}
		>
			<label>
				<small>{props.header}</small>
				<input
					type="checkbox"
					role="switch"
					defaultChecked={props.defaultOn}
					disabled={props.disabled}
					onChange={() => {
						isTouched = true
					}}
					ref={(element) => {
						input = element
					}}
				/>
				<b data-when="on">On</b>
				<b data-when="off">Off</b>
				<canvas
					aria-hidden="true"
					ref={(element) => {
						canvas = element
					}}
				/>
			</label>
		</ink-switch>
	)
}
