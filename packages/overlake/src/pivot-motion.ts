/**
 * The moving part of `PivotView` that CSS cannot do by itself: the header strip
 * that turns like a wheel. The drag and flick that move the pivot sideways are
 * `drag`'s, in `foundations/press.ts`.
 *
 * The strip shows each header once, starting with the selected one; a copy of
 * the header before it waits just off the left edge. Going forward, the strip
 * slides left by the width of the header that was selected, and that header
 * then moves to the far end. Going back, the header before takes the front and
 * the strip slides in from the left. A header chosen by pressing it is always
 * reached by going forward, through every header on the way, in half a second
 * altogether.
 */
import { tokenEasing } from "./easing.ts"

/** How long a strip at rest takes to move one header along. */
const STEP = 500
/** How long a header that has gone round to the far end takes to reappear. */
const FADE = 125

type Step = {
	to: number
	back: boolean
	duration: number | null
	eased: boolean
}

export type PivotHeaders = {
	/** Put `index` at the front without moving. */
	show: (index: number) => void
	/** Turn the strip from `from` to `to`. */
	move: (from: number, to: number, direction: `backward` | `forward`) => void
	/** Follow a drag of `distance` across a pivot `width` wide. */
	pan: (distance: number, width: number) => void
	/** Let go of a drag that came to nothing. */
	restore: (duration: number) => void
}

export function pivotHeaders(
	strip: HTMLElement,
	tablist: HTMLElement,
	mirror: HTMLElement,
	/** How long one header takes: a desk's are quicker than a phone's. */
	pace: () => number = () => STEP,
): PivotHeaders {
	// A text node of our own: the element has others in it, which whoever drew it
	// still needs, and `textContent` would wipe them out.
	const word = mirror.ownerDocument.createTextNode(``)
	mirror.append(word)
	let first = 0
	let offset = 0
	let running = false
	const queue: Step[] = []

	const tabs = (): HTMLElement[] =>
		[...tablist.children].filter(
			(child): child is HTMLElement => child instanceof HTMLElement,
		)
	const widthOf = (index: number): number => tabs()[index]?.offsetWidth ?? 0
	const before = (index: number): number => {
		const count = tabs().length
		return count === 0 ? 0 : (index - 1 + count) % count
	}
	const still = (): boolean =>
		matchMedia(`(prefers-reduced-motion: reduce)`).matches

	const place = (x: number): void => {
		offset = x
		strip.style.transform = x === 0 ? `` : `translateX(${x}px)`
	}
	const arrange = (index: number): void => {
		const all = tabs()
		all.forEach((tab, position) => {
			tab.style.order = String((position - index + all.length) % all.length)
		})
		word.data = all.length > 1 ? (all[before(index)]?.textContent ?? ``) : ``
		first = index
	}
	const slide = (
		from: number,
		to: number,
		duration: number,
		easing: string,
		done: () => void,
	): void => {
		running = true
		place(to)
		const animation = strip.animate(
			[
				{ transform: `translateX(${from}px)` },
				{ transform: `translateX(${to}px)` },
			],
			{ duration: still() ? 1 : duration, easing },
		)
		const finish = (): void => {
			running = false
			done()
		}
		animation.addEventListener(`finish`, finish)
		animation.addEventListener(`cancel`, finish)
	}
	/** A strip already part of the way there takes less than the full time. */
	const remaining = (width: number): number => {
		if (width === 0) return pace()
		const share = (width - Math.abs(offset)) / width
		return pace() / 2 + Math.abs(share === 0 ? 1 : share) * (pace() / 2)
	}

	const advance = (): void => {
		const step = queue.shift()
		if (step === undefined) return
		const ease = step.eased
			? tokenEasing(
					getComputedStyle(strip),
					`--ease-out-quartic`,
					`cubic-bezier(0.25, 1, 0.5, 1)`,
				)
			: `linear`
		if (step.back) {
			const width = widthOf(step.to)
			const duration = step.duration ?? remaining(width)
			const from = offset - width
			arrange(step.to)
			slide(from, 0, duration, ease, advance)
			return
		}
		const leaving = first
		const width = widthOf(leaving)
		slide(offset, -width, step.duration ?? remaining(width), ease, () => {
			const all = tabs()
			const moved = all[leaving]
			arrange(step.to)
			place(0)
			// It reappears at the far end only if there is room to see it there.
			const others = all.reduce(
				(sum, tab) => sum + (tab === moved ? 0 : tab.offsetWidth),
				0,
			)
			const room = strip.parentElement?.clientWidth ?? 0
			if (moved !== undefined && all.length > 1 && others < room) {
				moved.animate(
					{ opacity: [`0`, getComputedStyle(moved).opacity] },
					{ duration: still() ? 1 : FADE },
				)
			}
			advance()
		})
	}

	return {
		show(index) {
			arrange(index)
			place(0)
		},
		move(from, to, direction) {
			const count = tabs().length
			if (count < 2 || from === to) {
				if (!running && queue.length === 0) arrange(to)
				return
			}
			if (direction === `backward` && to === before(from)) {
				queue.push({ to, back: true, duration: null, eased: true })
			} else {
				const steps: { to: number; width: number }[] = []
				for (let index = from; index !== to; index = (index + 1) % count) {
					steps.push({ to: (index + 1) % count, width: widthOf(index) })
				}
				const total = steps.reduce((sum, step) => sum + step.width, 0)
				steps.forEach((step, position) => {
					queue.push({
						to: step.to,
						back: false,
						// One step keeps the time it has left; several share the half second.
						duration:
							steps.length === 1 || total === 0
								? null
								: (step.width / total) * pace(),
						eased: position === steps.length - 1,
					})
				})
			}
			if (!running) advance()
		},
		pan(distance, width) {
			if (running || queue.length > 0 || width === 0) return
			const header = distance < 0 ? widthOf(first) : widthOf(before(first))
			place((distance / width) * header)
		},
		restore(duration) {
			if (running || offset === 0) return
			slide(offset, 0, duration, `linear`, () => {})
		},
	}
}
