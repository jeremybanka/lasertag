import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { CROSS, figurePath, INNER, OUTER, spinner } from "./loader-figures.ts"
import { isStill, whileMoving } from "./loader-motion.ts"
import css from "./LoadingMark.module.css"

/**
 * A small mark for a wait of unknown length, beside whatever is on its way.
 * At rest it is a plain grey cross. While it is `loading` its middle turns one
 * way and its edge the other, and when it is done they join up again.
 *
 * Keep it on the page when nothing is loading, so that it has somewhere to
 * come to rest. It is as wide as a line of text until `width` says otherwise.
 * With `prefers-reduced-motion` it stands still, and is grey or in color.
 */
export function LoadingMark(
	props: ForwardableProps<{
		/** What is loading, for someone who is read the page. */
		label: string
		loading: boolean
		width?: string
	}>,
): SpaElement {
	const paths: (SVGPathElement | null)[] = [null, null]
	const spin = spinner([
		{ figures: OUTER, home: CROSS.outer, way: 1 },
		{ figures: INNER, home: CROSS.inner, way: -1 },
	])
	const draw = (): void => {
		const [outer, inner] = spin.now()
		const drawn = [figurePath(outer!.figure), figurePath(inner!.figure)]
		// Turned alike they are one shape, with no seam where the two meet.
		if (outer!.degrees === inner!.degrees) drawn.unshift(drawn.join(``), ``)
		;[outer!, inner!].forEach(({ degrees }, n) => {
			paths[n]?.setAttribute(`d`, drawn[n]!)
			paths[n]?.setAttribute(`transform`, `rotate(${degrees.toFixed(2)})`)
		})
	}
	const motion = whileMoving((seconds) => {
		if (isStill()) return false
		const isMoving = spin.step(seconds, props.loading)
		draw()
		return isMoving
	})
	let isHere = false
	/** Read whenever it is told something else, which is what wakes it. */
	const told = (): string | undefined => {
		const isLoading = props.loading
		if (isHere) motion.wake()
		return isLoading ? `` : undefined
	}
	onMount(() => {
		isHere = true
		draw()
		motion.wake()
	})
	onCleanup(motion.stop)
	return (
		<loading-mark
			class={css.class}
			data-loading={told()}
			role="progressbar"
			aria-label={props.label}
			aria-hidden={props.loading ? undefined : `true`}
			style={{ width: props.width }}
		>
			<svg viewBox="-50 -50 100 100" aria-hidden="true">
				{paths.map((_, n) => (
					<path
						key={n}
						ref={(element) => {
							paths[n] = element
						}}
					/>
				))}
			</svg>
		</loading-mark>
	)
}
