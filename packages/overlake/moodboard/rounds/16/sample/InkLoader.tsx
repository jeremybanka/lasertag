import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { clamp } from "../../../../src/random.ts"
import { isStill, onBeat } from "./beat.ts"
import css from "./InkLoader.module.css"
import type { Dials, FlatName, SpinName } from "./loaders.ts"
import { LOADERS } from "./loaders.ts"
import { inksOf, penOf } from "./pen.ts"

/** How far along it stands, in seconds, for whoever asked for less motion. */
const POSE = 1.35

/** A wait of unknown length, and what is there when there is none. */
export function InkLoader(props: {
	look: FlatName | SpinName
	/** Whether anything is loading. */
	wanted: boolean
	/** How fast, where 1 is as it was drawn. */
	speed: number
	dials: Dials
	/** Hears how many seconds are left until it tries again. */
	onLeft?: (seconds: number) => void
	/** How wide a square one is, in pixels. The others fill their place. */
	width?: number
}): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	let holder: HTMLElement | null = null
	let stop: (() => void) | undefined
	onMount(() => {
		const look = LOADERS[props.look]
		const loader = look.make()
		let before = performance.now()
		let last = ``
		stop = onBeat((now) => {
			if (!canvas || !holder) return
			const seconds = (clamp(now - before, 0, 100) / 1000) * props.speed
			before = now
			const wide = look.tall ? holder.clientWidth : (props.width ?? 24)
			const { wanted, dials } = props
			const inks = inksOf(canvas)
			const asked = [wanted, wide, isStill(), ...Object.values(dials)].join()
			const asDrawn = `${asked} ${Object.values(inks).join()}`
			let isMoving = false
			if (!isStill()) isMoving = loader.step(seconds, wanted, wide, dials)
			else if (asDrawn !== last)
				// It is run on to where it stands, and drawn once.
				for (let at = 0; at < (wanted ? POSE : 9); at += 1 / 30)
					loader.step(1 / 30, wanted, wide, dials)
			// One at rest costs nothing.
			if (!isMoving && asDrawn === last) return
			last = isMoving ? `` : asDrawn
			loader.draw(penOf(canvas, wide, look.tall ?? wide), inks, dials)
			props.onLeft?.(loader.left?.() ?? 0)
		})
	})
	onCleanup(() => stop?.())
	return (
		<ink-loader
			class={css.class}
			role="progressbar"
			aria-label="loading"
			aria-hidden={props.wanted ? undefined : `true`}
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
