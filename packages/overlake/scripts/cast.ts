import type { AccentName } from "../src/accent.ts"
import type { Grade } from "../src/cast.ts"
import { blend, distance, luminance } from "./color.ts"
import { castLab } from "../src/cast.ts"
import { fromLab, inGamut, parseHex, toHex, toLab } from "../src/oklab.ts"
import chromata from "../src/tokens/chromata.json" with { type: "json" }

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
 * would leave a danger too faint to be told from the ink or from a pest;
 * and at most this, or a clear one would let it shout over the page.
 */
const SIGNAL = { least: 0.125, most: 0.165 } as const

/** A color part of the way from one to another, in lightness, color and hue. */
function between(one: string, other: string, share: number): string {
	const [from] = toLab(parseHex(one))
	const [to] = toLab(parseHex(other))
	const lightness = from + (to - from) * share
	const chroma = chromaIn(one) + (chromaIn(other) - chromaIn(one)) * share
	const turn = ((hueOf(other) - hueOf(one) + 540) % 360) - 180
	const angle = ((hueOf(one) + turn * share) * Math.PI) / 180
	return toHex(
		fromLab([lightness, chroma * Math.cos(angle), chroma * Math.sin(angle)]),
	)
}

const { yellow, orange, red, green } = chromata.true

/**
 * What a pest is made from. It is a quarter tone, halfway between the
 * colorclock's yellow and its orange, and so is further from red than orange
 * is. It stands clear of the accent, too: beside a yellow or a gold one it is
 * the orange, and beside an orange one it is most of the way to the yellow,
 * though not all, as that is olive by day and lemon at night.
 */
export const PESTS = {
	amber: between(orange.hex, yellow.hex, 0.5),
	orange: orange.hex,
	yellower: between(orange.hex, yellow.hex, 0.75),
} as const

/** Which pest goes with an accent. */
export function pestBeside(accent: AccentName): keyof typeof PESTS {
	if (accent === `yellow` || accent === `citrinitas`) return `orange`
	return accent === `orange` ? `yellower` : `amber`
}

/**
 * What the signals are made from, in no light at all. Danger is red, and an
 * error is one kind of danger. A pest is yellow: a chore that nags until it is
 * done, and no danger if it is not.
 */
export const SIGNALS = {
	danger: red.hex,
	pest: PESTS.amber,
	success: green.hex,
} as const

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

/**
 * How far a tint takes a page from itself: enough to see, and no more. On a
 * dark page the same step is harder to see, so it is a longer one there.
 */
const TINT = { light: 0.026, dark: 0.048 }

/** The step a tint makes on this page. */
export function tintStep(page: string): number {
	return isLight(page) ? TINT.light : TINT.dark
}

/** Whether a tint shades this page, or lights it. */
export function isLight(page: string): boolean {
	return luminance(page) > 0.18
}

/** One color to lay over another, and how much of it. */
export type Layer = { hex: string; alpha: number }

/**
 * A signal as a tint of a page. On a light page it is multiplied in, as ink
 * is on paper, so nothing gets lighter. On a dark one it is screened, as a
 * lamp would be, so nothing gets darker. The same share would be loud on one
 * sky and lost on another, so it is as much as makes the same step on each.
 *
 * A blend mode would have the browser draw every row apart, and shows
 * nothing of the page through a row that is moving. So this is the same sum
 * worked out beforehand, as a plain layer. On the page it is exact, and on
 * the grounds near it, such as the cursor's, too close to see.
 */
export function tintOf(signal: string, page: string): Layer {
	const [ground, ink] = [bytesOf(page), bytesOf(signal)]
	const light = isLight(page)
	// Ink that keeps its own channel whole colors a page, and barely greys it.
	const most = Math.max(...ink)
	for (let share = 0.01; share < 0.6; share += 0.0025) {
		// How far each channel goes toward black, or toward white.
		const gone = ink.map((c) => share * (light ? 1 - c / most : c))
		const alpha = Math.max(...gone)
		const color = ground.map((g, at) => {
			const kept = 1 - (gone[at] as number) / alpha
			return light ? g * kept : 1 - (1 - g) * kept
		})
		const hex = `#${color
			.map((c) =>
				Math.round(c * 255)
					.toString(16)
					.padStart(2, `0`),
			)
			.join(``)}`
		if (distance(blend(page, hex, alpha), page) >= tintStep(page))
			return { hex, alpha }
	}
	throw new Error(`no tint of ${signal} shows on ${page}`)
}

/** The channels of a hex color, from 0 to 1, as a screen is given them. */
function bytesOf(hex: string): number[] {
	return [1, 3, 5].map((at) => Number.parseInt(hex.slice(at, at + 2), 16) / 255)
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
