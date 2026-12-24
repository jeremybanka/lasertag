import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { isStill, onBeat } from "./beat.ts"
import { cellsAcross, inksOf, sheetOf, wipe } from "./ink.ts"
import css from "./InkLoader.module.css"
import { drawShare, LOADERS } from "./loaders.ts"

/** A moment that says what it is, for whoever has asked for less motion. */
const POSE = 1.1

/** A wait of unknown length, or with a `share`, of a known one. */
export function InkLoader(props: {
	look: keyof typeof LOADERS | `share`
	/** How fast, where 1 is as it was drawn. */
	speed: number
	/** How wide a square is, in pixels; a bar is as wide as there is room. */
	width?: number
	/** Hears how far along a known one is, on every frame. */
	onShare?: (share: number) => void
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
			const t = isStill() ? POSE : seconds
			const inks = inksOf(canvas)
			if (props.look === `share`) {
				const sheet = sheetOf(canvas, cellsAcross(holder.clientWidth, 3), 4, 3)
				wipe(sheet)
				// It goes in fits and starts, as things do, and begins again.
				const at = (t % 9) / 7.5
				const share = Math.min(1, at + Math.sin(at * 9) * 0.045)
				drawShare(sheet, share, t, inks)
				props.onShare?.(share)
				return
			}
			const look = LOADERS[props.look]
			const isBar = look.form === `bar`
			const wide = props.width ?? look.size
			let sheet
			if (isBar) {
				const cell = look.size / look.cells
				const across = cellsAcross(holder.clientWidth, cell)
				sheet = sheetOf(canvas, across, look.cells, cell)
			} else if (props.look === `word`) {
				const cell = Math.max(1.5, wide / 84)
				sheet = sheetOf(
					canvas,
					Math.round(wide / cell),
					Math.round(wide / 3.1 / cell),
					cell,
				)
			} else sheet = sheetOf(canvas, look.cells, look.cells, wide / look.cells)
			wipe(sheet)
			look.draw(sheet, t, inks)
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
