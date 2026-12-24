import { clamp, hash } from "../../../../src/random.ts"

/** Starts at full tilt and eases off: the higher `k`, the harder. */
export const expOut = (x: number, k: number): number =>
	(1 - Math.exp(-k * clamp(x))) / (1 - Math.exp(-k))
/** Starts slowly and leaves at full tilt. */
export const expIn = (x: number, k: number): number =>
	(Math.exp(k * clamp(x)) - 1) / (Math.exp(k) - 1)
/** Slow, very fast, and slow. */
export const snap = (x: number, k = 4): number =>
	x < 0.5 ? expIn(x * 2, k) / 2 : 0.5 + expOut(x * 2 - 1, k) / 2
export const lerp = (from: number, to: number, share: number): number =>
	from + (to - from) * share

/**
 * `at`, so much nearer to `goal` as the core curve would bring it in `past`,
 * if it goes all the way in `takes`. It has no beginning, so it can be caught.
 */
export function chase(
	at: number,
	goal: number,
	past: number,
	takes: number,
): number {
	const next = goal + (at - goal) * Math.exp((-6 * past) / takes)
	return Math.abs(next - goal) < 0.003 ? goal : next
}

/**
 * How far one of the five dots is, so many seconds after it set out. It darts
 * a third of the way in half a second, drifts the next third over a second
 * and a half, and darts the last. All that is here is timed by it.
 */
export function dart(seconds: number): number {
	if (seconds < 0.5) return expOut(seconds / 0.5, 1) / 3
	if (seconds < 2) return 1 / 3 + (seconds - 0.5) / 4.5
	return 2 / 3 + expIn((seconds - 2) / 0.5, 1) / 3
}
/** How long that takes. */
export const DART = 2.5

/** When it passes a place, from 0 to 1: `dart` the other way about. */
export function dartAt(place: number): number {
	const third = clamp(place) * 3
	if (third < 1) return -Math.log(1 - third * (1 - Math.exp(-1))) * 0.5
	if (third < 2) return 0.5 + (third - 1) * 1.5
	return 2 + Math.log(1 + (third - 2) * (Math.E - 1)) * 0.5
}

/** Every one of these takes what is square to what is diagonal, and back. */
const ODD = [45, 135, 225, 315]
export const oddTurn = (index: number, salt = 0): number =>
	ODD[Math.floor(hash(index, salt, 9) * 4)]!
