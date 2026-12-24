import { exponentialEaseIn, exponentialEaseOut } from "./easing.ts"
import { clamp, hash } from "./random.ts"

export const lerp = (from: number, to: number, share: number): number =>
	from + (to - from) * share

/** Slow, very fast, and slow. It goes nowhere past where it stops. */
export const snap = (share: number, exponent = 4): number => {
	const at = clamp(share)
	return at < 0.5
		? exponentialEaseIn(exponent)(at * 2) / 2
		: 0.5 + exponentialEaseOut(exponent)(at * 2 - 1) / 2
}

/**
 * When something passes a place from 0 to 1, in seconds, on the timing the
 * five dots had: a third in half a second, a third in a second and a half, and
 * the last third in half a second.
 */
export function dartAt(place: number): number {
	const third = clamp(place) * 3
	if (third < 1) return -Math.log(1 - third * (1 - Math.exp(-1))) * 0.5
	if (third < 2) return 0.5 + (third - 1) * 1.5
	return 2 + Math.log(1 + (third - 2) * (Math.E - 1)) * 0.5
}

/** Every one of these takes what is square to what is diagonal, and back. */
const ODD = [45, 135, 225, 315]
export const oddTurn = (index: number, salt: number): number =>
	ODD[Math.floor(hash(index, salt, 9) * ODD.length)]!

export const isStill = (): boolean =>
	matchMedia(`(prefers-reduced-motion: reduce)`).matches

/**
 * Runs something on every frame for as long as it says that it is moving.
 * `wake` starts it again. One that is at rest costs nothing.
 */
export function whileMoving(step: (seconds: number) => boolean) {
	let frame = 0
	let before = 0
	const run = (now: number): void => {
		// A page that was hidden goes on from where it was.
		const seconds = clamp(now - before, 0, 100) / 1000
		before = now
		frame = 0
		if (step(seconds)) frame = requestAnimationFrame(run)
	}
	return {
		wake(): void {
			if (frame !== 0) return
			before = performance.now()
			frame = requestAnimationFrame(run)
		},
		stop(): void {
			cancelAnimationFrame(frame)
			frame = 0
		},
	}
}
