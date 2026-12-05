/**
 * The moving parts of `Microsoft.Phone.Controls.Pivot` that CSS cannot do by
 * itself: the header strip that turns like a wheel, and the drag and flick
 * that move the pivot sideways.
 *
 * This follows the control's own code. The strip shows each header once,
 * starting with the selected one; a copy of the header before it waits just
 * off the left edge. Going forward, the strip slides left by the width of the
 * header that was selected, and that header then moves to the far end. Going
 * back, the header before takes the front and the strip slides in from the
 * left. A header chosen by pressing it is always reached by going forward,
 * through every header on the way, in half a second altogether.
 */
import { tokenEasing } from "./easing.ts"

/** How long a strip at rest takes to move one header along. */
const STEP = 500
/** How long a header that has gone round to the far end takes to reappear. */
const FADE = 125
/**
 * The speed, in pixels per millisecond, above which a release counts as a
 * flick. The phone left this to the platform and no number was published.
 */
const FLICK = 0.3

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
): PivotHeaders {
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
		mirror.textContent =
			all.length > 1 ? (all[before(index)]?.textContent ?? ``) : ``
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
		if (width === 0) return STEP
		const share = (width - Math.abs(offset)) / width
		return STEP / 2 + Math.abs(share === 0 ? 1 : share) * (STEP / 2)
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
								: (step.width / total) * STEP,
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

/**
 * Listen for a sideways drag or flick on `view`. The gesture begins once the
 * finger has moved twelve reference pixels, and belongs to the pivot only if
 * that first movement was more sideways than up or down. On release, a flick
 * turns the pivot whichever way it went, and so does a drag of a third of the
 * pivot's width; anything less is let go.
 *
 * Returns a function that stops listening.
 */
export function pivotDrag(
	view: HTMLElement,
	handlers: {
		/** False while there is nothing to turn to. */
		enabled: () => boolean
		drag: (distance: number, width: number) => void
		release: () => void
		/** `1` is the next item, `-1` the one before. */
		turn: (delta: -1 | 1) => void
	},
): () => void {
	let pointer: number | null = null
	let originX = 0
	let originY = 0
	let sideways = false
	let suppressClick = false
	let trail: { x: number; time: number }[] = []

	const deadZone = (): number =>
		Number.parseFloat(
			getComputedStyle(view).getPropertyValue(`--pivot-dead-zone`),
		) || 10

	const end = (): void => {
		pointer = null
		sideways = false
		trail = []
		view.style.userSelect = ``
	}
	const down = (event: PointerEvent): void => {
		if (pointer !== null || !handlers.enabled()) return
		if (event.pointerType === `mouse` && event.button !== 0) return
		pointer = event.pointerId
		originX = event.clientX
		originY = event.clientY
		sideways = false
		suppressClick = false
		trail = []
	}
	const move = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		const x = event.clientX - originX
		const y = event.clientY - originY
		if (!sideways) {
			const zone = deadZone()
			if (Math.abs(x) <= zone && Math.abs(y) <= zone) return
			if (Math.abs(y) > Math.abs(x)) {
				end()
				return
			}
			sideways = true
			// The pointer may already be gone; the drag works without capture.
			try {
				view.setPointerCapture(event.pointerId)
			} catch {}
			view.style.userSelect = `none`
			getSelection()?.removeAllRanges()
		}
		trail.push({ x: event.clientX, time: event.timeStamp })
		while (trail.length > 2 && event.timeStamp - (trail[0]?.time ?? 0) > 100) {
			trail.shift()
		}
		handlers.drag(x, view.clientWidth)
	}
	const up = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		if (!sideways) {
			end()
			return
		}
		const x = event.clientX - originX
		const earliest = trail[0]
		const elapsed = earliest ? event.timeStamp - earliest.time : 0
		const speed =
			earliest && elapsed > 0 ? (event.clientX - earliest.x) / elapsed : 0
		suppressClick = true
		setTimeout(() => {
			suppressClick = false
		})
		end()
		if (Math.abs(speed) >= FLICK) handlers.turn(speed < 0 ? 1 : -1)
		else if (Math.abs(x) >= view.clientWidth / 3) handlers.turn(x <= 0 ? 1 : -1)
		else handlers.release()
	}
	const cancel = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		const wasSideways = sideways
		end()
		if (wasSideways) handlers.release()
	}
	/** A drag that ends over a row or a header is not a press of it. */
	const click = (event: MouseEvent): void => {
		if (!suppressClick) return
		suppressClick = false
		event.stopPropagation()
		event.preventDefault()
	}
	/** Pictures and links would otherwise be dragged out from under a mouse. */
	const dragStart = (event: DragEvent): void => {
		if (pointer !== null) event.preventDefault()
	}

	view.addEventListener(`pointerdown`, down)
	view.addEventListener(`pointermove`, move)
	view.addEventListener(`pointerup`, up)
	view.addEventListener(`pointercancel`, cancel)
	view.addEventListener(`click`, click, true)
	view.addEventListener(`dragstart`, dragStart)
	return () => {
		view.removeEventListener(`pointerdown`, down)
		view.removeEventListener(`pointermove`, move)
		view.removeEventListener(`pointerup`, up)
		view.removeEventListener(`pointercancel`, cancel)
		view.removeEventListener(`click`, click, true)
		view.removeEventListener(`dragstart`, dragStart)
	}
}
