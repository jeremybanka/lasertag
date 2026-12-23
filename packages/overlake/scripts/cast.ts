import type { Grade } from "../src/cast.ts"
import { castLab } from "../src/cast.ts"
import { fromLab, inGamut, parseHex, toHex, toLab } from "../src/oklab.ts"

/**
 * Casting a hex color, for the token generator and the stories. The grades
 * themselves ship, in `src/cast.ts`, because pictures are cast as they load.
 */

export type { Grade } from "../src/cast.ts"
export { allowance, castPixels, gradeOf, pictureGradeOf } from "../src/cast.ts"

/** A hex color, cast. Color the screen cannot show is given up evenly. */
export function cast(hex: string, grade: Grade): string {
	const [lightness, a, b] = castLab(toLab(parseHex(hex)), grade)
	let low = 0
	let high = 1
	if (inGamut(fromLab([lightness, a, b])))
		return toHex(fromLab([lightness, a, b]))
	for (let step = 0; step < 16; step++) {
		const middle = (low + high) / 2
		if (inGamut(fromLab([lightness, a * middle, b * middle]))) low = middle
		else high = middle
	}
	return toHex(fromLab([lightness, a * low, b * low]))
}

/**
 * How much color a signal has, as Oklch chroma: at least this, or a dull sky
 * would leave an error too faint to be told from the ink or from a warning;
 * and at most this, or a clear one would let it shout over the page.
 */
const SIGNAL = { least: 0.125, most: 0.165 } as const

/**
 * A color that says how something went, cast. It is in the light of its
 * atmosphere as every other color is, and is never lost in it nor louder than
 * it needs to be.
 */
export function castSignal(hex: string, grade: Grade): string {
	const [lightness, a, b] = toLab(parseHex(cast(hex, grade)))
	const now = Math.hypot(a, b)
	const held = Math.min(SIGNAL.most, Math.max(SIGNAL.least, now)) / now
	return toHex(fromLab([lightness, a * held, b * held]))
}

/** The hue of a hex color, in degrees of Oklch. */
export function hueOf(hex: string): number {
	const [, a, b] = toLab(parseHex(hex))
	return ((Math.atan2(b, a) * 180) / Math.PI + 360) % 360
}

/** How much color a hex color has, as Oklch chroma. */
export function chromaIn(hex: string): number {
	const [, a, b] = toLab(parseHex(hex))
	return Math.hypot(a, b)
}
