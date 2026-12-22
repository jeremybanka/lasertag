/**
 * The wheel, read as what it is.
 *
 * A mouse wheel clicks and a trackpad carries. One click of a wheel is one
 * step, wherever the wheel steps something. Fingers on a trackpad are not
 * clicks: one swipe is one step however long it coasts, and where something
 * can be carried (a pivot's page) the fingers carry it.
 *
 * No browser says which of the two it is hearing, so this goes by what each
 * sends:
 *
 * - A wheel measured in lines or pages is a wheel.
 * - So is one whose old measure is a whole number of 120s, which is what a
 *   click has been since the first wheel mouse, unless it is only three times
 *   the new measure, which is how one system reports a trackpad.
 * - So is a turn that begins with a jump of `notch` or more. Fingers start
 *   slowly.
 * - A small event that nothing follows was a click after all, from a wheel
 *   this could not recognize: it is a step too, a moment late. If the next
 *   event turns out to have come close behind it, and only the page was too
 *   busy to hear it, the two are one swipe, and the swipe has had its step.
 *
 * The phone has no wheel of its own; a mouse's wheel steps its wheels and
 * lists the same way, with a larger notch.
 */
import type { Surface } from "./surface.ts"

export type WheelTuning = {
	/** How much trackpad travel makes one step, in CSS pixels. */
	notch: number
	/** How long the wheel is quiet before its next event begins a new turn. */
	quiet: number
	/** How long a small first event waits for a second before it is a click. */
	lone: number
	/** The least travel that is meant, in CSS pixels. */
	meant: number
}

export const DESK_WHEEL: Readonly<WheelTuning> = {
	notch: 50,
	quiet: 140,
	lone: 45,
	meant: 3,
}

/** The phone's wheels step a whole item, so a trackpad must travel further. */
export const PHONE_WHEEL: Readonly<WheelTuning> = {
	notch: 100,
	quiet: 140,
	lone: 45,
	meant: 3,
}

export function wheelTuning(surface: Surface): Readonly<WheelTuning> {
	return surface === `desk` ? DESK_WHEEL : PHONE_WHEEL
}

/** The wheel's old measures, which browsers still send beside the new. */
type LegacyWheel = { wheelDeltaX?: number; wheelDeltaY?: number }

/** The fields of a `WheelEvent` a reader needs. */
export type WheelReading = Pick<
	WheelEvent,
	`deltaMode` | `deltaX` | `deltaY` | `timeStamp`
> &
	LegacyWheel

/** Pixels a line of wheel travel counts for. */
const LINE = 40
const PAGE = 800

/** The travel of one event in CSS pixels, and whether it is sideways. */
export function wheelTravel(event: WheelReading): {
	dx: number
	dy: number
	delta: number
	sideways: boolean
} {
	const scale = event.deltaMode === 1 ? LINE : event.deltaMode === 2 ? PAGE : 1
	const dx = event.deltaX * scale
	const dy = event.deltaY * scale
	const sideways = Math.abs(dx) > Math.abs(dy)
	return { dx, dy, delta: sideways ? dx : dy, sideways }
}

/**
 * Reads a stream of wheel events into turns. Keep one per thing the wheel
 * steps, and give it every event.
 */
export class WheelReader {
	private swept = 0
	private heardAt = -Infinity
	private armed = true
	private clicking = false
	/** How many clicks the event just heard carries. */
	private clicks = 1
	private lone: ReturnType<typeof setTimeout> | undefined
	/** The last event was taken for a click because nothing had followed it. */
	private guessed = false
	private readonly tuning: Readonly<WheelTuning>
	constructor(tuning: Readonly<WheelTuning> = DESK_WHEEL) {
		this.tuning = tuning
	}

	/**
	 * Take an event into the turn it belongs to, and say whether that turn is
	 * a wheel going round in clicks (`true`) or fingers on a trackpad. `now` is
	 * when the event was made, not when it is heard: a slow frame holds events
	 * back, and the fingers never paused.
	 */
	hear(event: WheelReading, now: number = event.timeStamp): boolean {
		const { delta, sideways } = wheelTravel(event)
		const since = now - this.heardAt
		const lonely = this.guessed && since > this.tuning.lone
		if (this.guessed && !lonely) this.armed = false
		this.guessed = false
		if (lonely || since > this.tuning.quiet) {
			this.swept = 0
			this.armed = true
			this.clicking = Math.abs(delta) >= this.tuning.notch
		}
		this.heardAt = now
		clearTimeout(this.lone)
		const legacy = Math.abs(
			(sideways ? event.wheelDeltaX : event.wheelDeltaY) ?? 0,
		)
		// A wheel spun fast may send several clicks as one event; the old
		// measure counts them, 120 to a click.
		this.clicks = legacy > 0 && legacy % 120 === 0 ? legacy / 120 : 1
		if (
			event.deltaMode !== 0 ||
			(legacy > 0 && legacy % 120 === 0 && legacy !== Math.abs(delta) * 3)
		) {
			this.clicking = true
		}
		return this.clicking
	}

	/**
	 * Turn the travel of the event just heard into steps, for what changes in
	 * steps. Every click of a wheel is a step, even when one event carries
	 * several. A trackpad's swipe is one step once it has gone a notch,
	 * however long it coasts.
	 */
	step(delta: number, act: (way: -1 | 1) => void): void {
		if (this.clicking) {
			const way = delta > 0 ? 1 : -1
			for (let click = 0; click < this.clicks; click++) act(way)
			return
		}
		if (!this.armed) return
		this.swept += delta
		const way = this.swept > 0 ? 1 : -1
		if (Math.abs(this.swept) >= this.tuning.notch) {
			this.armed = false
			act(way)
			return
		}
		this.lone = setTimeout(() => {
			if (Math.abs(this.swept) < this.tuning.meant) return
			this.guessed = true
			act(way)
		}, this.tuning.lone)
	}

	/**
	 * Turn the travel of the event just heard into steps, for what is carried
	 * along rather than turned, as a slider is. Every click of a wheel is a
	 * step. Fingers on a trackpad make one for each `per` pixels they go, so
	 * a long swipe goes far and a short one a little way.
	 */
	carry(delta: number, per: number, act: (steps: number) => void): void {
		if (this.clicking) {
			act((delta > 0 ? 1 : -1) * this.clicks)
			return
		}
		const first = this.swept === 0
		this.swept += delta
		const steps = Math.trunc(this.swept / per)
		if (steps !== 0) {
			this.swept -= steps * per
			act(steps)
			return
		}
		// What nothing follows was a click of a wheel this could not recognize.
		if (!first) return
		this.lone = setTimeout(() => {
			const { swept } = this
			if (Math.abs(swept) < this.tuning.meant) return
			this.swept = 0
			act(swept > 0 ? 1 : -1)
		}, this.tuning.lone)
	}

	/** Forget the turn in progress. */
	reset(): void {
		clearTimeout(this.lone)
		this.guessed = false
		this.swept = 0
		this.heardAt = -Infinity
		this.armed = true
		this.clicking = false
		this.clicks = 1
	}
}
