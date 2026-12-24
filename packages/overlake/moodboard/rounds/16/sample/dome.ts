/** What is seen somewhere through a lens, and how much larger it is there. */
export type Seen = { at: number; scale: number }

/** The lens that is so many `times` larger in the middle, as an angle. */
function angleOf(times: number): number {
	let [low, high] = [0.001, 1.569]
	for (let n = 0; n < 24; n++) {
		const middle = (low + high) / 2
		if (Math.tan(middle) / middle < times) low = middle
		else high = middle
	}
	return low
}

/**
 * A fisheye as wide as whatever it is over. All of it is still there: the
 * middle is so many times larger, and the rest is pinched up to either end.
 * Places run from 0 in the middle to 1 at an end.
 */
export function domeOf(times: number) {
	const angle = angleOf(Math.max(1.0001, times))
	const steep = Math.tan(angle)
	const scale = (out: number): number =>
		(steep * Math.cos(out * angle) ** 2) / angle
	return {
		/** What is behind a place on the page. */
		behind: (out: number): Seen => ({
			at: Math.tan(out * angle) / steep,
			scale: scale(out),
		}),
		/** Where on the page something comes out. */
		ahead(at: number): Seen {
			const out = Math.atan(at * steep) / angle
			return { at: out, scale: scale(out) }
		},
	}
}
