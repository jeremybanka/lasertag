import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { isStill, onBeat } from "./beat.ts"
import css from "./InkLoader.module.css"
import type { Dials, FlatName, SpinName } from "./loaders.ts"
import { LOADERS } from "./loaders.ts"
import { inksOf, penOf } from "./pen.ts"

/**
 * A moment that says what it is, for whoever has asked for less motion: at
 * rest for one that turns, and well on its way for one that goes across.
 */
const POSE = { turns: 0.1, crosses: 1.35 }

/** A wait of unknown length. */
export function InkLoader(props: {
	look: FlatName | SpinName
	/** How fast, where 1 is as it was drawn. */
	speed: number
	dials: Dials
	/** Hears how many seconds it has run, on every frame. */
	onSeconds?: (seconds: number) => void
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
			const t = isStill() ? POSE[look.tall ? `crosses` : `turns`] : seconds
			look.draw(pen, t, inksOf(canvas), props.dials)
			props.onSeconds?.(t)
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
