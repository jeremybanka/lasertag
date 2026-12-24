import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { clamp } from "../../../../src/random.ts"
import { tilt } from "../../../../src/tilt.ts"
import { isStill, onBeat } from "./beat.ts"
import css from "./InkSwitch.module.css"
import { inksOf, penOf } from "./pen.ts"
import type { SwitchName } from "./switches.ts"
import { SWITCHES } from "./switches.ts"
import { chase } from "./time.ts"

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
	let body: HTMLElement | null = null
	let input: HTMLInputElement | null = null
	let stop: (() => void) | undefined
	let isTouched = false
	let press = 0.5
	let isHeld = false
	/** It leans as a tile does, wherever on its row it is pressed. */
	const lean = (
		as: `onPointerCancel` | `onPointerDown` | `onPointerLeave` | `onPointerUp`,
		event: PointerEvent,
	): void => {
		if (!body || props.disabled) return
		isHeld = as === `onPointerDown` && event.button === 0
		if (isHeld) {
			const { left, width } = body.getBoundingClientRect()
			press = Math.min(1, Math.max(0, (event.clientX - left) / width))
		}
		const { button, clientX, clientY } = event
		tilt[as]({ button, clientX, clientY, currentTarget: body } as never)
	}
	onMount(() => {
		let goal: 0 | 1 = props.defaultOn ? 1 : 0
		let held = 0
		let turnedAt = -1e6
		let before = performance.now()
		const look = SWITCHES[props.look]
		const draw = look.make(goal)
		let last = ``
		stop = onBeat((now) => {
			if (!canvas || !input) return
			const scale = props.scale ?? 1
			if (props.shows && !isTouched && !isStill() && now - turnedAt > REST)
				input.checked = !input.checked
			const next = input.checked ? 1 : 0
			if (next !== goal) turnedAt = now
			goal = next
			// Without motion it is there at once.
			const pace = isStill() ? 1e4 : props.speed
			const past = clamp(now - before, 0, 50) * pace
			before = now
			held = chase(held, isHeld ? 1 : 0, past, 160)
			const since = (now - turnedAt) * pace
			const inks = inksOf(canvas)
			const asDrawn = [goal, scale, held, ...Object.values(inks)].join()
			if (asDrawn === last && since > 2000) return
			last = asDrawn
			const pen = penOf(canvas, look.width, look.height, scale)
			draw(pen, { goal, since, past, press, held }, inks)
		})
	})
	onCleanup(() => stop?.())
	return (
		<ink-switch
			class={css.class}
			data-disabled={props.disabled ? `` : undefined}
			data-large={(props.scale ?? 1) > 1 ? `` : undefined}
		>
			<label
				onPointerDown={(event) => {
					isTouched = true
					lean(`onPointerDown`, event)
				}}
				onPointerUp={(event) => {
					lean(`onPointerUp`, event)
				}}
				onPointerLeave={(event) => {
					lean(`onPointerLeave`, event)
				}}
				onPointerCancel={(event) => {
					lean(`onPointerCancel`, event)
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
				<switch-body
					ref={(element) => {
						body = element
					}}
				>
					<canvas
						aria-hidden="true"
						ref={(element) => {
							canvas = element
						}}
					/>
				</switch-body>
			</label>
		</ink-switch>
	)
}
