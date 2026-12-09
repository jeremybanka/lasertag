import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { ditherPath, frostPattern } from "./dither.ts"
import css from "./FrostedPane.module.css"

/**
 * Frosted glass behind dense content, for a page that has a sky or any
 * other backdrop moving under it. Experimental.
 *
 * Behind the content the glass is solid: the page color, a little clear,
 * over a blur of whatever is beneath. Past the content's edges it breaks
 * up into dither cells that thin out into noise, so the frost seems to
 * spread from the middle of the content and never crosses it. The glass
 * is only ever the page color over something between the page and the
 * third wash, so text on it keeps the contrast it has on the page.
 *
 * `cell` is the size of one cell in reference pixels, and `bleed` how many
 * cells past the content the frost reaches. The frost draws outside the
 * pane's box, so leave it that much room.
 */
export function FrostedPane(
	props: ForwardableProps<{
		cell?: number
		bleed?: number
		seed?: number
		children?: Children
	}>,
): SpaElement {
	const bleed = props.bleed ?? 6
	let pane: HTMLElement | null = null
	let glass: HTMLElement | null = null
	let observer: ResizeObserver | null = null
	let shape = ``

	const draw = () => {
		if (!pane || !glass) return
		const cell = Number.parseFloat(getComputedStyle(glass).paddingLeft)
		if (!(cell > 0)) return
		const width = pane.clientWidth
		const height = pane.clientHeight
		const columns = Math.ceil(width / cell) + bleed * 2
		const rows = Math.ceil(height / cell) + bleed * 2
		const left = (columns * cell - width) / 2
		const top = (rows * cell - height) / 2
		const next = `${columns} ${rows} ${left.toFixed(2)} ${top.toFixed(2)}`
		if (next === shape) return
		shape = next
		const pattern = frostPattern({
			columns,
			rows,
			bleed,
			seed: props.seed,
			content: [
				left / cell,
				top / cell,
				(left + width) / cell,
				(top + height) / cell,
			],
		})
		const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none"><path d="${ditherPath(pattern)}"/></svg>`
		glass.style.setProperty(
			`--frost-mask`,
			`url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
		)
		glass.style.left = `${-left}px`
		glass.style.top = `${-top}px`
		glass.style.width = `${columns * cell}px`
		glass.style.height = `${rows * cell}px`
	}

	onMount(() => {
		if (!pane) return
		observer = new ResizeObserver(draw)
		observer.observe(pane)
		draw()
	})
	onCleanup(() => observer?.disconnect())

	return (
		<frosted-pane
			class={css.class}
			ref={(element) => {
				pane = element
			}}
			style={{ "--frost-cell": `calc(${props.cell ?? 8} * var(--rpx))` }}
		>
			<frost-glass
				aria-hidden="true"
				ref={(element) => {
					glass = element
				}}
			/>
			<frost-content>{props.children}</frost-content>
		</frosted-pane>
	)
}
