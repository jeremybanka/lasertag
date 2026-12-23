import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { castPicture } from "./sky-pictures.ts"
import css from "./SkyPicture.module.css"

/**
 * A photograph, in the light of the sky it is under. It belongs to the page
 * and is still cheerful: under cloud, rain and snow, and at dawn, it keeps
 * most of its color, and by day its white is brighter than the page. At night
 * it has no blue in it.
 *
 * `ContactAvatar`, `StartTile` and `LiveTile` show their pictures with it. It
 * is as large as you make it, and the picture fills it.
 *
 * A picture from another origin is cast only if that origin shares it (CORS),
 * and otherwise is shown as it was taken. For a picture whose exact colors
 * matter, or one that moves, use an `img`.
 */
export function SkyPicture(
	props: ForwardableProps<{
		src: string
		/** What it shows, or nothing if words near it say so. */
		alt: string
		draggable?: boolean
	}>,
): SpaElement {
	const { src: _src, alt: _alt, draggable: _draggable, ...rest } = props
	let image: HTMLImageElement | null = null
	let canvas: HTMLCanvasElement | null = null
	let stop = (): void => {}
	onMount(() => {
		if (image && canvas) stop = castPicture(image, canvas)
	})
	onCleanup(() => {
		stop()
	})
	return (
		<sky-picture class={css.class} {...rest}>
			<img
				src={props.src}
				alt={props.alt}
				draggable={props.draggable}
				ref={(element) => {
					image = element
				}}
			/>
			<canvas
				aria-hidden="true"
				ref={(element) => {
					canvas = element
				}}
			/>
		</sky-picture>
	)
}
