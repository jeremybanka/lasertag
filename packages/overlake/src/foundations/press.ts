/**
 * Pressing, holding and dragging.
 *
 * - On the phone a finger presses, holds and drags, and a drag let go fast
 *   enough is a flick. Holding asks a thing for its commands.
 * - On the desk nothing is held. Resting the pointer on a thing asks it for
 *   its commands, and so does the mouse's other button, at once. A mouse
 *   does not flick; fingers on a trackpad carry, which is the wheel's
 *   business (`wheel.ts`).
 *
 * On both, the keyboard's menu key and Shift+F10 ask as well, except in a
 * field typed into, whose own menu has its copy and paste.
 */
import { isTyping } from "./keys.ts"
import type { Binding, Surface } from "./surface.ts"

/** How long a finger is held before it asks for commands, in milliseconds. */
export const PHONE_HOLD = 500

/** How long the pointer rests on a thing before it says what can be done. */
export const DESK_REST = 650

/** How long the keys rest before the cursor's thing says what can be done. */
export const DESK_KEYS_REST = 450

/**
 * How far a press may wander, in CSS pixels, and still be a press: past it,
 * a finger is dragging, and a mouse is too.
 */
export const PHONE_SLOP = 10
export const DESK_SLOP = 3

/**
 * The speed, in pixels per millisecond, above which a release counts as a
 * flick. The phone left this to the platform and no number was published.
 */
export const FLICK = 0.3

/** How much of the drag's end is read for its speed, in milliseconds. */
const TRAIL = 100

type Point = { x: number; y: number }

export type HoldCause = `button` | `hold` | `keys` | `rest`

export type HoldOptions = {
	surface: Surface
	/**
	 * Asked for commands: by a held finger (`hold`, the phone) or a resting
	 * pointer (`rest`, the desk), by the mouse's other button (`button`), or
	 * by the menu key or Shift+F10 (`keys`). `at` is where, for a pointer.
	 */
	onHold: (cause: HoldCause, at: Point | undefined) => void
	/** How long a hold or a rest takes; by default the surface's. */
	delay?: number
	/** False while there is nothing to ask for. */
	enabled?: boolean
}

/**
 * Listen on `element` for a request for its commands, in whichever form the
 * surface takes it.
 */
export function hold(
	element: HTMLElement,
	initial: HoldOptions,
): Binding<HoldOptions> {
	let options = initial
	let timer: ReturnType<typeof setTimeout> | undefined
	let origin: Point | undefined
	let pointer: number | undefined
	/** A held finger has asked: the click and the menu that follow are its. */
	let held = false

	const enabled = (): boolean => options.enabled !== false
	const ask = (cause: HoldCause, at: Point | undefined): void => {
		if (enabled()) options.onHold(cause, at)
	}
	const stop = (): void => {
		clearTimeout(timer)
		timer = undefined
		pointer = undefined
	}

	const pointerdown = (event: PointerEvent): void => {
		stop()
		held = false
		if (options.surface === `desk` || !event.isPrimary) return
		if (event.pointerType !== `touch` && event.pointerType !== `pen`) return
		pointer = event.pointerId
		origin = { x: event.clientX, y: event.clientY }
		const at = origin
		timer = setTimeout(() => {
			timer = undefined
			held = true
			ask(`hold`, at)
		}, options.delay ?? PHONE_HOLD)
	}
	const pointermove = (event: PointerEvent): void => {
		if (options.surface === `desk`) {
			if (event.pointerType !== `mouse`) return
			if (event.movementX === 0 && event.movementY === 0) return
			clearTimeout(timer)
			const at = { x: event.clientX, y: event.clientY }
			timer = setTimeout(() => {
				timer = undefined
				ask(`rest`, at)
			}, options.delay ?? DESK_REST)
			return
		}
		if (event.pointerId !== pointer || origin === undefined) return
		const far = Math.hypot(event.clientX - origin.x, event.clientY - origin.y)
		if (far > PHONE_SLOP) stop()
	}
	const contextmenu = (event: MouseEvent): void => {
		// A field's own menu, with its copy and paste, is the field's.
		if (isTyping(event.target)) return
		event.preventDefault()
		stop()
		// A long press sends the menu event too; the hold has already asked.
		if (held) return
		ask(`button`, { x: event.clientX, y: event.clientY })
	}
	const click = (event: MouseEvent): void => {
		if (!held) return
		held = false
		event.preventDefault()
		event.stopPropagation()
	}
	const keydown = (event: KeyboardEvent): void => {
		if (isTyping(event.target)) return
		if (
			event.key === `ContextMenu` ||
			(event.shiftKey && event.key === `F10`)
		) {
			event.preventDefault()
			ask(`keys`, undefined)
		}
	}

	element.addEventListener(`pointerdown`, pointerdown)
	element.addEventListener(`pointermove`, pointermove)
	element.addEventListener(`pointerup`, stop)
	element.addEventListener(`pointercancel`, stop)
	element.addEventListener(`pointerleave`, stop)
	element.addEventListener(`wheel`, stop, { passive: true })
	element.addEventListener(`contextmenu`, contextmenu)
	element.addEventListener(`click`, click, true)
	element.addEventListener(`keydown`, keydown)

	return {
		update(next) {
			options = next
			if (!enabled()) stop()
		},
		dispose() {
			stop()
			element.removeEventListener(`pointerdown`, pointerdown)
			element.removeEventListener(`pointermove`, pointermove)
			element.removeEventListener(`pointerup`, stop)
			element.removeEventListener(`pointercancel`, stop)
			element.removeEventListener(`pointerleave`, stop)
			element.removeEventListener(`wheel`, stop)
			element.removeEventListener(`contextmenu`, contextmenu)
			element.removeEventListener(`click`, click, true)
			element.removeEventListener(`keydown`, keydown)
		},
	}
}

export type DragMove = { dx: number; dy: number }

export type DragRelease = DragMove & {
	/** Speed at release along each axis, in pixels per millisecond. */
	vx: number
	vy: number
	/** Which way a flick went along the drag's axis, or 0 for no flick. */
	flick: -1 | 0 | 1
}

export type DragOptions = {
	surface: Surface
	/**
	 * `x` or `y`: the drag belongs to this element only if its first movement
	 * past the slop is mostly along that axis; otherwise it is left to scroll.
	 */
	axis?: `both` | `x` | `y`
	/**
	 * How far a press wanders before it is a drag; by default the surface's.
	 * A function is asked at each press, for a slop that scales with the page.
	 */
	slop?: number | (() => number)
	/** False while there is nothing to drag. */
	enabled?: () => boolean
	onStart?: (event: PointerEvent) => void
	onMove: (moved: DragMove, event: PointerEvent) => void
	onEnd: (release: DragRelease, event: PointerEvent) => void
	/** The drag was taken away: the pointer was cancelled mid-drag. */
	onCancel?: () => void
}

/**
 * Listen on `element` for a drag. It begins once the pointer has moved past
 * the slop, captures the pointer, and keeps the selection still; a click at
 * its end is not a press of whatever it ended over. On the phone a fast
 * release is a flick; on the desk a mouse's release never is.
 */
export function drag(
	element: HTMLElement,
	initial: DragOptions,
): Binding<DragOptions> {
	let options = initial
	let pointer: number | undefined
	let origin: Point = { x: 0, y: 0 }
	let dragging = false
	let swallowClick = false
	let trail: (Point & { time: number })[] = []
	let zone = PHONE_SLOP

	const slop = (): number => {
		const given = options.slop
		if (typeof given === `function`) return given()
		return given ?? (options.surface === `desk` ? DESK_SLOP : PHONE_SLOP)
	}
	const end = (): void => {
		pointer = undefined
		dragging = false
		trail = []
		element.style.userSelect = ``
	}
	const down = (event: PointerEvent): void => {
		if (pointer !== undefined || options.enabled?.() === false) return
		if (event.pointerType === `mouse` && event.button !== 0) return
		pointer = event.pointerId
		origin = { x: event.clientX, y: event.clientY }
		dragging = false
		swallowClick = false
		trail = []
		zone = slop()
	}
	const move = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		const dx = event.clientX - origin.x
		const dy = event.clientY - origin.y
		if (!dragging) {
			if (Math.abs(dx) <= zone && Math.abs(dy) <= zone) return
			const axis = options.axis ?? `both`
			if (
				(axis === `x` && Math.abs(dy) > Math.abs(dx)) ||
				(axis === `y` && Math.abs(dx) > Math.abs(dy))
			) {
				end()
				return
			}
			dragging = true
			// The pointer may already be gone; the drag works without capture.
			try {
				element.setPointerCapture(event.pointerId)
			} catch {}
			element.style.userSelect = `none`
			getSelection()?.removeAllRanges()
			options.onStart?.(event)
		}
		trail.push({ x: event.clientX, y: event.clientY, time: event.timeStamp })
		while (
			trail.length > 2 &&
			event.timeStamp - (trail[0]?.time ?? 0) > TRAIL
		) {
			trail.shift()
		}
		options.onMove({ dx, dy }, event)
	}
	const up = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		if (!dragging) {
			end()
			return
		}
		const dx = event.clientX - origin.x
		const dy = event.clientY - origin.y
		const first = trail[0]
		const elapsed = first ? event.timeStamp - first.time : 0
		const vx = first && elapsed > 0 ? (event.clientX - first.x) / elapsed : 0
		const vy = first && elapsed > 0 ? (event.clientY - first.y) / elapsed : 0
		const along =
			options.axis === `y`
				? vy
				: options.axis === `x`
					? vx
					: Math.abs(vx) >= Math.abs(vy)
						? vx
						: vy
		const flicks = options.surface === `phone` || event.pointerType !== `mouse`
		const flick = flicks && Math.abs(along) >= FLICK ? (along < 0 ? -1 : 1) : 0
		swallowClick = true
		setTimeout(() => {
			swallowClick = false
		})
		end()
		options.onEnd({ dx, dy, vx, vy, flick }, event)
	}
	const cancel = (event: PointerEvent): void => {
		if (event.pointerId !== pointer) return
		const was = dragging
		end()
		if (was) options.onCancel?.()
	}
	/** A drag that ends over a button is not a press of it. */
	const click = (event: MouseEvent): void => {
		if (!swallowClick) return
		swallowClick = false
		event.stopPropagation()
		event.preventDefault()
	}
	/** Pictures and links would otherwise be dragged out from under a mouse. */
	const dragstart = (event: DragEvent): void => {
		if (pointer !== undefined) event.preventDefault()
	}

	element.addEventListener(`pointerdown`, down)
	element.addEventListener(`pointermove`, move)
	element.addEventListener(`pointerup`, up)
	element.addEventListener(`pointercancel`, cancel)
	element.addEventListener(`click`, click, true)
	element.addEventListener(`dragstart`, dragstart)

	return {
		update(next) {
			options = next
		},
		dispose() {
			end()
			element.removeEventListener(`pointerdown`, down)
			element.removeEventListener(`pointermove`, move)
			element.removeEventListener(`pointerup`, up)
			element.removeEventListener(`pointercancel`, cancel)
			element.removeEventListener(`click`, click, true)
			element.removeEventListener(`dragstart`, dragstart)
		},
	}
}
