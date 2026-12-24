import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onMount } from "@atom.io/spa"

import type { Trying } from "./loader-figures.ts"
import { figurePath, trier } from "./loader-figures.ts"
import { isStill, whileMoving } from "./loader-motion.ts"
import css from "./ReconnectMark.module.css"
import { clamp } from "./random.ts"

/** Where its edge is, and how far along it goes, from the middle of a side. */
const EDGE = 4.6

/**
 * Whether there is a connection. With one it is a plain grey cross. Without
 * one it draws in its arms and waits, and its edge runs down to `retryAt`, a
 * time as `Date.now()` gives it. With no `retryAt`, or once that has passed, it
 * is trying: it throws out its arms and turns. When a try works, it opens to a
 * cross and stays.
 *
 * Wait longer after each try that fails: one second, then two, four and eight.
 * Say beside it that there is no connection, and how long until the next try.
 */
export function ReconnectMark(
	props: ForwardableProps<{
		connected: boolean
		retryAt?: number | undefined
		width?: string
	}>,
): SpaElement {
	let mark: HTMLElement | null = null
	let arms: SVGPathElement | null = null
	let edge: SVGPathElement | null = null
	const tries = trier()
	let since = 0
	let until: number | undefined
	const wanted = (): Trying => {
		if (props.connected) return `rest`
		return until !== undefined && until > Date.now() ? `wait` : `try`
	}
	const draw = (): void => {
		// Without motion each of the three is only a shape.
		const { arm, degrees, opened, beat } = isStill()
			? {
					arm: wanted() === `wait` ? 1.6 : 5.5,
					degrees: 0,
					opened: 1,
					beat: wanted(),
				}
			: tries.now()
		arms?.setAttribute(`d`, figurePath([0, 0, arm, 0]))
		arms?.setAttribute(`transform`, `rotate(${degrees.toFixed(2)})`)
		const left =
			until === undefined
				? 0
				: clamp((until - Date.now()) / Math.max(1, until - since))
		const reach = EDGE * opened * left
		edge?.setAttribute(
			`d`,
			beat === `wait` && reach > 0 ? figurePath([EDGE, 0, EDGE, reach]) : ``,
		)
		edge?.setAttribute(`transform`, `rotate(${degrees.toFixed(2)})`)
		mark?.toggleAttribute(`data-trying`, beat === `try` || beat === `done`)
	}
	const motion = whileMoving((seconds) => {
		const isMoving = isStill()
			? wanted() === `wait`
			: tries.step(seconds, wanted())
		draw()
		return isMoving
	})
	let isHere = false
	/** Read whenever it is told something else, which is what wakes it. */
	const told = (): string | undefined => {
		const { connected, retryAt } = props
		if (retryAt !== until) [since, until] = [Date.now(), retryAt]
		if (isHere) motion.wake()
		return connected ? `` : undefined
	}
	onMount(() => {
		isHere = true
		draw()
		motion.wake()
	})
	onCleanup(motion.stop)
	return (
		<reconnect-mark
			class={css.class}
			data-connected={told()}
			role="img"
			aria-label={props.connected ? `connected` : `no connection`}
			style={{ width: props.width }}
			ref={(element) => {
				mark = element
			}}
		>
			<svg viewBox="-50 -50 100 100" aria-hidden="true">
				<path
					ref={(element) => {
						arms = element
					}}
				/>
				<path
					ref={(element) => {
						edge = element
					}}
				/>
			</svg>
		</reconnect-mark>
	)
}
