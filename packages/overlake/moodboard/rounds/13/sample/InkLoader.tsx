import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { isStill, onBeat } from "./beat.ts"
import css from "./InkLoader.module.css"
import type { FlatName, SpinName } from "./loaders.ts"
import { LOADERS } from "./loaders.ts"
import { inksOf, penOf } from "./pen.ts"

/** A moment that says what it is, for whoever has asked for less motion. */
const POSE = 1.35

/** A wait of unknown length. */
export function InkLoader(props: {
	look: FlatName | SpinName
	/** How fast, and how thick its lines are, where 1 is as it was drawn. */
	speed: number
	stroke: number
	/** How wide a square one is, in pixels. The others fill their place. */
	width?: number
}): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	let holder: HTMLElement | null = null
	let stop: (() => void) | undefined
	onMount(() => {
		let seconds = 0
		let before = performance.now()
		stop = onBeat((now) => {
			if (!canvas || !holder) return
			seconds += (Math.min(100, now - before) / 1000) * props.speed
			before = now
			const look = LOADERS[props.look]
			const wide = look.tall ? holder.clientWidth : (props.width ?? 24)
			const pen = penOf(canvas, wide, look.tall ?? wide)
			look.draw(pen, isStill() ? POSE : seconds, inksOf(canvas), props.stroke)
		})
	})
	onCleanup(() => stop?.())
	return (
		<ink-loader
			class={css.class}
			role="progressbar"
			aria-label="loading"
			ref={(element) => {
				holder = element
			}}
		>
			<canvas
				aria-hidden="true"
				ref={(element) => {
					canvas = element
				}}
			/>
		</ink-loader>
	)
}
