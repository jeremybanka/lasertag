import type { SpaElement } from "@atom.io/spa"

import { tokenEasing, tokenMilliseconds } from "../src/easing.ts"
import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./MotionStage.module.css"

/** What a stage plays, each kept or broken in the one way its rule is about. */
type Play =
	| `turnstile`
	| `spin`
	| `pace`
	| `slow`
	| `in-turn`
	| `at-once`
	| `none`
	| `lost`

const HIDDEN = { opacity: 0 }
const SHOWN = { opacity: 1 }

/**
 * Two pages, one going and one coming, to be played as often as wanted. The
 * good ones use the library's own durations and curves.
 */
export function MotionStage(props: { play: Play }): SpaElement {
	const play = (button: Element): void => {
		const stage = button.closest(`motion-stage`)?.firstElementChild
		const [first, second] = stage?.children ?? []
		if (first === undefined || second === undefined) return
		for (const page of [first, second])
			for (const animation of page.getAnimations()) animation.cancel()
		const style = getComputedStyle(first)
		const enter = tokenMilliseconds(style, `--duration-enter`)
		const exit = tokenMilliseconds(style, `--duration-exit`)
		const easeEnter = tokenEasing(style, `--ease-enter`, `ease-out`)
		const easeExit = tokenEasing(style, `--ease-exit`, `ease-in`)
		const leave = (to: string, duration = exit, easing = easeExit): void => {
			first.animate([{ transform: `none` }, { transform: to }], {
				duration,
				easing,
				fill: `forwards`,
			})
			first.animate([SHOWN, HIDDEN], {
				delay: duration,
				duration: 1,
				fill: `forwards`,
			})
		}
		const arrive = (
			from: string,
			delay = exit,
			duration = enter,
			easing = easeEnter,
		): void => {
			second.animate([SHOWN, SHOWN], { delay, duration: 1, fill: `forwards` })
			second.animate([{ transform: from }, { transform: `none` }], {
				delay,
				duration,
				easing,
				fill: `both`,
			})
		}
		const turned = (angle: string): string => {
			const turn = Number.parseFloat(style.getPropertyValue(angle))
			// The tokens turn the other way to CSS.
			return `perspective(40rem) rotateY(${-turn}deg)`
		}
		// Even what is wrong here does not move for someone who asked for less.
		const less = matchMedia(`(prefers-reduced-motion: reduce)`).matches
		const time = (long: number): number => (less ? 1 : long)
		const plays: Record<Play, () => void> = {
			turnstile: () => {
				leave(turned(`--turnstile-forward-out-angle`))
				arrive(turned(`--turnstile-forward-in-angle`))
			},
			spin: () => {
				leave(`rotate(360deg) scale(0)`, time(700), `ease`)
				arrive(`rotate(-360deg) scale(0)`, time(700), time(700), `ease`)
			},
			pace: () => {
				leave(`translateX(-110%)`)
				arrive(`translateX(110%)`)
			},
			slow: () => {
				leave(`translateX(-110%)`, time(1200), `linear`)
				arrive(`translateX(110%)`, time(1200), time(1200), `linear`)
			},
			"in-turn": () => {
				leave(`translateX(-110%)`)
				arrive(`translateX(110%)`)
			},
			"at-once": () => {
				leave(`translateX(-110%)`, time(900), `ease`)
				arrive(`translateX(110%)`, 0, time(900), `ease`)
			},
			none: () => {
				leave(`none`, 1)
				arrive(`none`, 1, 1)
			},
			lost: () => {
				leave(`none`, 1)
			},
		}
		plays[props.play]()
	}
	return (
		<motion-stage class={css.class}>
			<stage-pages>
				<stage-page>
					<strong>letters</strong>
					<span>Ana Ferreira</span>
					<span>Kofi Mensah</span>
				</stage-page>
				<stage-page>
					<strong>Ana Ferreira</strong>
					<span>Winter timetable: the last changes</span>
				</stage-page>
			</stage-pages>
			<ButtonLine>
				<PushButton
					onClick={(event) => {
						play(event.currentTarget)
					}}
				>
					play
				</PushButton>
			</ButtonLine>
		</motion-stage>
	)
}
