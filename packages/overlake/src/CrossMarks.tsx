import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { crossPath } from "./crosses.ts"
import css from "./CrossMarks.module.css"
import type { CutLook } from "./GlassCut.tsx"
import { GlassCut } from "./GlassCut.tsx"

/**
 * Small crosses where lines would meet, in place of the lines. Experimental.
 *
 * They mark out the nearest positioned ancestor. `columns` and `rows` count
 * the crosses, from edge to edge: 3 by 3 stands at the corners of four equal
 * parts, and 2 by 1 at the two ends of a band. With `pitch` they are a field
 * instead, that many pixels apart and centered.
 *
 * In `ink` they divide a page. A field belongs on a window onto the sky, in
 * `frosted` or `ground`, as `SigilMark` has them. They are decoration, so the
 * grouping they show must be plain without them.
 */
export function CrossMarks(
	props: ForwardableProps<{
		columns?: number
		rows?: number
		pitch?: number
		size?: number
		stroke?: number
		look?: CutLook
		strength?: number
	}>,
): SpaElement {
	let marks: HTMLElement | null = null
	let sizes: ResizeObserver | null = null
	const size = () => props.size ?? (props.pitch === undefined ? 28 : 18)

	onMount(() => {
		if (!marks) return
		sizes = new ResizeObserver(([entry]) => {
			if (!entry || !marks) return
			const { width, height } = entry.contentRect
			const { left, top } = marks.getBoundingClientRect()
			const path = crossPath({
				origin: [left, top],
				width: width - size(),
				height: height - size(),
				columns: props.columns ?? 2,
				rows: props.rows ?? 2,
				pitch: props.pitch,
				size: size(),
				stroke: props.stroke ?? 2,
			})
			marks.style.setProperty(`--sigil-cut`, `path("${path || `M0 0Z`}")`)
		})
		sizes.observe(marks)
	})
	onCleanup(() => {
		sizes?.disconnect()
	})

	return (
		<cross-marks
			class={css.class}
			aria-hidden="true"
			style={{ "--cross-size": `${size()}px`, "--sigil-cut": `path("M0 0Z")` }}
			ref={(element) => {
				marks = element
			}}
		>
			<GlassCut
				look={props.look}
				strength={props.strength ?? (props.look ? 1 : 0.7)}
			/>
		</cross-marks>
	)
}
