import { tokenEasing } from "../../../src/easing.ts"
import {
	DESK_WHEEL,
	drag,
	prefersReducedMotion,
	WheelReader,
	wheelTravel,
} from "../../../src/foundations/index.ts"
import { pivotHeaders } from "../../../src/pivot-motion.ts"

/** Where there are no keys, as the stylesheets have it: there, a finger swipes. */
const KEYLESS = `(pointer: coarse), (width < 41rem)`

/** What a turn takes, for a key, for a pointer and for a finger. */
const PACE = { keys: 120, pointer: 220, finger: 250 } as const
/** How far off the new view starts where nothing carried it, in CSS pixels. */
const STEP_IN = 28

export type FramePivotParts = {
	header: HTMLElement
	strip: HTMLElement
	tablist: HTMLElement
	mirror: HTMLElement
	body: HTMLElement
}

export type FramePivot = {
	/** Put the view in front, without moving. */
	show: (index: number) => void
	/** The view has changed: turn the headers to it, and bring it in. */
	turned: (
		from: number,
		to: number,
		way: -1 | 1,
		by: `keys` | `pointer`,
	) => void
	dispose: () => void
}

/**
 * A frame's views, as a pivot. It is `PivotView`'s wheel of headers over a
 * page that is not its own: the view in front stands first and the rest wait
 * after it, however many there are, and past the last is the first again.
 *
 * A finger carries the page sideways, with the headers, and turns it when it
 * is flicked or carried a third of the way. The wheel turns it from the
 * headers, and fingers going sideways on a trackpad from anywhere.
 */
export function framePivot(
	parts: FramePivotParts,
	options: { count: () => number; turn: (way: -1 | 1) => void },
): FramePivot {
	const { header, strip, tablist, mirror, body } = parts
	let pace: number = PACE.pointer
	/** How far a finger had carried the page when it let go of it. */
	let carried: number | undefined
	const headers = pivotHeaders(strip, tablist, mirror, () => pace)

	const easing = (): string =>
		tokenEasing(
			getComputedStyle(body),
			`--ease-out-quartic`,
			`cubic-bezier(0.25, 1, 0.5, 1)`,
		)
	const back = (): void => {
		const from = body.style.translate
		body.style.translate = ``
		if (from !== `` && !prefersReducedMotion()) {
			body.animate([{ translate: from }, { translate: `0px` }], {
				duration: PACE.finger,
				easing: easing(),
			})
		}
		headers.restore(PACE.finger)
	}
	const dragged = drag(body, {
		surface: `phone`,
		axis: `x`,
		enabled: () => options.count() > 1 && matchMedia(KEYLESS).matches,
		onMove: ({ dx }) => {
			body.style.translate = `${dx}px`
			headers.pan(dx, body.clientWidth)
		},
		onEnd: ({ dx, flick }) => {
			const far = Math.abs(dx) >= body.clientWidth / 3
			if (flick === 0 && !far) {
				back()
				return
			}
			carried = dx
			options.turn((flick === 0 ? dx : flick) < 0 ? 1 : -1)
		},
		onCancel: back,
	})

	const wheel = new WheelReader(DESK_WHEEL)
	const onWheel = (event: WheelEvent): void => {
		if (event.ctrlKey || event.altKey || options.count() < 2) return
		const { delta, sideways } = wheelTravel(event)
		const onHeaders =
			event.target instanceof Node && header.contains(event.target)
		// Up and down over the page scrolls it, as everywhere.
		if (!onHeaders && !sideways) return
		event.preventDefault()
		wheel.hear(event)
		wheel.step(delta, options.turn)
	}
	// Not passive: a sideways wheel must not take the browser back a page.
	for (const element of [header, body])
		element.addEventListener(`wheel`, onWheel, { passive: false })

	return {
		show: (index) => {
			headers.show(index)
		},
		turned: (from, to, way, by) => {
			const start =
				carried === undefined ? undefined : carried + way * body.clientWidth
			carried = undefined
			body.style.translate = ``
			pace = start === undefined ? PACE[by] : PACE.finger
			headers.move(from, to, way === 1 ? `forward` : `backward`)
			if (prefersReducedMotion()) return
			// Carried, the new view comes from where it would be beside the old one.
			body.animate(
				start === undefined
					? [
							{ translate: `${way * STEP_IN}px`, opacity: 0.2 },
							{ translate: `0px`, opacity: 1 },
						]
					: [{ translate: `${start}px` }, { translate: `0px` }],
				{ duration: pace, easing: easing() },
			)
		},
		dispose: () => {
			dragged.dispose()
			wheel.reset()
			for (const element of [header, body])
				element.removeEventListener(`wheel`, onWheel)
		},
	}
}
