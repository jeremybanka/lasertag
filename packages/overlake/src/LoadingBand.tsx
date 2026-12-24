import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import { inkBand } from "./band-ink.ts"
import { BAND_ROWS, bandOf } from "./loader-band.ts"
import { isStill, whileMoving } from "./loader-motion.ts"
import css from "./LoadingBand.module.css"

/**
 * A wide figure for the very top of a page, from one edge to the other, that
 * says whether the page is `loading`. While it is, a little of the figure
 * changes at every beat of a calm heart. When it is done, whatever it has
 * become is cut down and left there in grey, so it comes to rest as something
 * else each time.
 *
 * It is large, so it should be rare: for when the whole page is waiting and
 * nothing on it can show that. Values that are faint until they come already
 * do, and beside one thing a `LoadingMark` is enough.
 *
 * Keep it on the page when nothing is loading, so that nothing moves when
 * something is. With `prefers-reduced-motion` it is only whole or cut down.
 */
export function LoadingBand(
	props: ForwardableProps<{
		/** What is loading, for someone who is read the page. */
		label: string
		loading: boolean
	}>,
): SpaElement {
	let root: HTMLElement | null = null
	let canvas: HTMLCanvasElement | null = null
	let sizes: ResizeObserver | undefined
	let band: ReturnType<typeof bandOf> | undefined
	let isTurningColor = false
	const motion = whileMoving((seconds) => {
		if (!root || !canvas) return false
		const { clientWidth: width, clientHeight: height } = root
		const ratio = devicePixelRatio || 1
		const wide = Math.round(width * ratio)
		const tall = Math.round(height * ratio)
		if (wide === 0 || tall === 0) return false
		if (canvas.width !== wide || canvas.height !== tall)
			[canvas.width, canvas.height] = [wide, tall]
		const { loading } = props
		band ??= bandOf(loading)
		const columns = width / 2 / (height / BAND_ROWS)
		// Without motion it is as it will be, once it has finished changing.
		if (isStill()) for (let n = 0; n < 30; n++) band.step(0.1, loading, columns)
		const isMoving = band.step(seconds, loading, columns)
		const { color } = getComputedStyle(root)
		inkBand(canvas, { rows: BAND_ROWS, loose: 1.25, color }, band.full)
		return isTurningColor || (isMoving && !isStill())
	})
	let isHere = false
	/** Read whenever it is told something else, which is what wakes it. */
	const told = (): string | undefined => {
		const isLoading = props.loading
		if (isHere) motion.wake()
		return isLoading ? `` : undefined
	}
	/** Its color goes over to another, as the sky changes too. */
	const turnColor = (isTurning: boolean) => (): void => {
		isTurningColor = isTurning
		motion.wake()
	}
	const [begin, end] = [turnColor(true), turnColor(false)]
	onMount(() => {
		if (!root) return
		isHere = true
		sizes = new ResizeObserver(motion.wake)
		sizes.observe(root)
		root.addEventListener(`transitionrun`, begin)
		root.addEventListener(`transitionend`, end)
		motion.wake()
	})
	onCleanup(() => {
		sizes?.disconnect()
		motion.stop()
	})
	return (
		<loading-band
			class={css.class}
			data-loading={told()}
			role="progressbar"
			aria-label={props.label}
			aria-hidden={props.loading ? undefined : `true`}
			ref={(element) => {
				root = element
			}}
		>
			<canvas
				aria-hidden="true"
				ref={(element) => {
					canvas = element
				}}
			/>
		</loading-band>
	)
}
