import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { isStill, onBeat } from "./beat.ts"
import css from "./InkSwitch.module.css"
import { inksOf, penOf } from "./pen.ts"
import type { SwitchName } from "./switches.ts"
import { SWITCHES } from "./switches.ts"

/** How long one that shows itself rests between turns, in milliseconds. */
const REST = 2400

/** A real switch. It turns from wherever it is caught. */
export function InkSwitch(props: {
	look: SwitchName
	header: string
	/** How fast, where 1 is as it was drawn. */
	speed: number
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
	let listen: ((event: PointerEvent) => void) | undefined
	onMount(() => {
		let on = props.defaultOn ? 1 : 0
		let press = 0.5
		listen = (event) => {
			if (!canvas) return
			const { left, width } = canvas.getBoundingClientRect()
			press = Math.min(1, Math.max(0, (event.clientX - left) / width))
		}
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
			const by = isStill() ? 1 : ((now - before) / look.takes) * props.speed
			before = now
			on = goal > on ? Math.min(goal, on + by) : Math.max(goal, on - by)
			const inks = inksOf(canvas)
			const drawnAs = [
				props.look,
				on,
				goal,
				scale,
				...Object.values(inks),
				document.fonts.status,
			].join()
			if (drawnAs === last) return
			last = drawnAs
			const pen = penOf(canvas, look.width, look.height, scale)
			look.draw(pen, { on, goal, press }, inks)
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
			<label
				onPointerDown={(event) => {
					listen?.(event)
				}}
			>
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
