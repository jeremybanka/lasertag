import type { SpaElement } from "@atom.io/spa"
import { onMount } from "@atom.io/spa"

import type { Grade } from "../../scripts/cast.ts"
import { castPixels } from "../../scripts/cast.ts"
import css from "./CastPicture.module.css"

/** The most pixels across that a picture is cast at. */
const ACROSS = 320

/**
 * A picture, cast in an atmosphere: every pixel goes through the grade.
 * Without a `grade` it is drawn as it was taken.
 */
export function CastPicture(props: {
	src: string
	label: string
	grade?: Grade
}): SpaElement {
	let canvas: HTMLCanvasElement | null = null
	onMount(() => {
		const image = new Image()
		image.addEventListener(`load`, () => {
			const context = canvas?.getContext(`2d`, { willReadFrequently: true })
			if (!canvas || !context) return
			const scale = Math.min(1, ACROSS / image.naturalWidth)
			canvas.width = Math.round(image.naturalWidth * scale)
			canvas.height = Math.round(image.naturalHeight * scale)
			context.drawImage(image, 0, 0, canvas.width, canvas.height)
			if (!props.grade) return
			const pixels = context.getImageData(0, 0, canvas.width, canvas.height)
			castPixels(pixels.data, props.grade)
			context.putImageData(pixels, 0, 0)
		})
		image.src = props.src
	})
	return (
		<cast-picture class={css.class}>
			<canvas
				role="img"
				aria-label={props.label}
				ref={(element) => {
					canvas = element
				}}
			/>
		</cast-picture>
	)
}
