import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { animate, exponentialEaseOut } from "./easing.ts"
import css from "./PanoramaView.module.css"

/** The panorama's flick, snap and entrance: 800ms on an exponential ease, exponent 5. */
const PAN_DURATION = 800
const panEase = exponentialEaseOut(5)

/**
 * A wide canvas seen through a narrow window. Three layers pan at three
 * speeds, all the same way: the sections fastest, the title slower, the
 * backdrop slowest. Each section stops short of the window's edge so the
 * next one peeks in.
 *
 * Fill it with `PanoramaItem`s. Dragging and flicking use the browser's own
 * scroll snapping; the arrow keys pan one section on the original curve.
 *
 * The backdrop is `image`, or whatever is given as `backdrop`, such as a
 * `ContourBackdrop`. It travels a third as far as the title and is that much
 * wider than the window, so it is never cut off. `--panorama-backdrop-rate`
 * sets another share of the title's travel, and `--panorama-backdrop-width`
 * a width outright: its travel is then that width less the window's. Set
 * `distant` for a backdrop that is very far away, like the sky: it is barely
 * wider than the window and barely moves.
 */
export function PanoramaView(
	props: ForwardableProps<{
		title: string
		children?: Children
		image?: string
		backdrop?: Children
		distant?: boolean
	}>,
): SpaElement {
	let root: HTMLElement | null = null
	let track: HTMLElement | null = null
	let stop = (): void => {}
	onMount(() => {
		root?.style.setProperty(
			`--panorama-sections`,
			String(track?.children.length ?? 1),
		)
	})
	onCleanup(() => {
		stop()
	})
	const panBy = (sections: number): void => {
		if (!track) return
		const element = track
		const first = element.firstElementChild
		if (!first) return
		const width = first.getBoundingClientRect().width
		const from = element.scrollLeft
		const index = Math.round(from / width) + sections
		const last = element.children.length - 1
		const to = Math.min(Math.max(index, 0), last) * width
		if (to === from) return
		stop()
		element.style.scrollSnapType = `none`
		stop = animate(
			PAN_DURATION,
			panEase,
			(progress) => {
				element.scrollLeft = from + (to - from) * progress
			},
			() => {
				element.style.scrollSnapType = ``
			},
		)
	}
	return (
		<panorama-view
			class={css.class}
			ref={(element) => {
				root = element
			}}
			data-distant={props.distant ? `` : undefined}
			style={{
				"--panorama-image": props.image ? `url("${props.image}")` : undefined,
			}}
		>
			<panorama-backdrop>{props.backdrop}</panorama-backdrop>
			<h1>{props.title}</h1>
			<panorama-track
				ref={(element) => {
					track = element
				}}
				tabIndex={0}
				role="region"
				aria-label={props.title}
				onKeyDown={(event) => {
					if (event.target !== event.currentTarget) return
					if (event.key === `ArrowRight`) panBy(1)
					if (event.key === `ArrowLeft`) panBy(-1)
				}}
			>
				{props.children}
			</panorama-track>
		</panorama-view>
	)
}
