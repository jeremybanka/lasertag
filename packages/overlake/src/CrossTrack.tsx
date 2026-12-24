import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import css from "./CrossTrack.module.css"
import { dartAt, isStill, oddTurn, snap, whileMoving } from "./loader-motion.ts"

/** How long it is from one turn to the next, and how long a turn takes. */
const [PERIOD, TAKES] = [2.5, 0.75]
/** How much later a cross goes than the one in the middle. */
const late = (far: number): number => dartAt(far / 2) * 0.8

/**
 * Five crosses, evenly spread, that turn over from the middle out. When it is
 * over, any that stand on a slant turn upright, and they all go grey.
 */
export function CrossTrack(props: { idle: boolean }): SpaElement {
	const crosses = [-2, -1, 0, 1, 2].map((at) => ({
		element: null as HTMLElement | null,
		far: Math.abs(at),
		way: at < 0 ? -1 : 1,
		laps: 0,
		next: 0,
		base: 0,
		by: 0,
		past: 0,
	}))
	let clock = 0
	let wasIdle: boolean | undefined
	const motion = whileMoving((seconds) => {
		const { idle } = props
		if (isStill()) {
			for (const { element } of crosses)
				element?.toggleAttribute(`data-on`, !idle)
			return false
		}
		if (idle !== wasIdle) {
			;[wasIdle, clock] = [idle, 0]
			for (const cross of crosses)
				cross.next = late(cross.far) * (idle ? 0.5 : 1)
		}
		clock += seconds
		let isMoving = !idle
		for (const cross of crosses) {
			if (cross.by !== 0) cross.past += seconds
			if (cross.past >= TAKES) {
				// Every turn is odd, so it stands square, then diagonal, and so on.
				;[cross.base, cross.by, cross.past] = [45 - cross.base, 0, 0]
			}
			const isDue = clock >= cross.next
			if (isDue) cross.element?.toggleAttribute(`data-on`, !idle)
			if (isDue && cross.by === 0 && (!idle || cross.base !== 0)) {
				cross.by = idle ? 45 : oddTurn(cross.far * 31 + ++cross.laps, 8)
				cross.next += PERIOD
			}
			isMoving ||= cross.by !== 0 || !isDue
			const angle = cross.base + cross.by * snap(cross.past / TAKES)
			if (cross.element)
				cross.element.style.rotate = `${(angle * cross.way).toFixed(2)}deg`
		}
		return isMoving
	})
	let isHere = false
	/** Read whenever it is told something else, which is what wakes it. */
	const told = (): string | undefined => {
		const { idle } = props
		if (isHere) motion.wake()
		return idle ? `` : undefined
	}
	onMount(() => {
		isHere = true
		motion.wake()
	})
	onCleanup(motion.stop)
	return (
		<cross-track class={css.class} data-idle={told()}>
			{crosses.map((cross, n) => (
				<track-cross
					key={n}
					ref={(element) => {
						cross.element = element
					}}
				/>
			))}
		</cross-track>
	)
}
