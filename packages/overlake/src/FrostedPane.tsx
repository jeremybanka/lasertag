import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { ditherPath, frostPattern } from "./dither.ts"
import css from "./FrostedPane.module.css"

/** How far each layer reaches, as a share of `bleed`, outermost first. */
const LAYERS = [1, 0.62, 0.3]

/**
 * Frosted glass behind dense content, for a page that has a sky or any
 * other backdrop moving under it. Experimental.
 *
 * The glass is three layers of dither, each the page color a little clear
 * over a blur of whatever is beneath, laid one over the next. The outermost
 * reaches furthest and is thinnest; each layer in reaches less far and
 * blocks more; all three are solid under the content. So the frost seems
 * to thicken toward the middle of the content and break into noise at its
 * edges, and never crosses the content itself. Text on it reads on the page
 * color over something between the page and the third wash, so it keeps
 * the contrast it has on the page.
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
	const glasses: HTMLElement[] = []
	let observer: ResizeObserver | null = null
	let shape = ``

	const draw = () => {
		const first = glasses[0]
		if (!pane || !first) return
		const cell = Number.parseFloat(getComputedStyle(first).paddingLeft)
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
		const content: [number, number, number, number] = [
			left / cell,
			top / cell,
			(left + width) / cell,
			(top + height) / cell,
		]
		glasses.forEach((glass, index) => {
			const pattern = frostPattern({
				columns,
				rows,
				bleed: bleed * (LAYERS[index] ?? 1),
				seed: (props.seed ?? 0) * 7 + index,
				content,
			})
			const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${columns} ${rows}" preserveAspectRatio="none"><path d="${ditherPath(pattern, { radius: 0.4 })}"/></svg>`
			glass.style.setProperty(
				`--frost-mask`,
				`url("data:image/svg+xml,${encodeURIComponent(svg)}")`,
			)
			glass.style.left = `${-left}px`
			glass.style.top = `${-top}px`
			glass.style.width = `${columns * cell}px`
			glass.style.height = `${rows * cell}px`
		})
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
			style={{ "--frost-cell": `calc(${props.cell ?? 12} * var(--rpx))` }}
		>
			{LAYERS.map((_, index) => (
				<frost-glass
					aria-hidden="true"
					data-layer={index + 1}
					ref={(element) => {
						if (element) glasses[index] = element
					}}
				/>
			))}
			<frost-content>{props.children}</frost-content>
		</frosted-pane>
	)
}
