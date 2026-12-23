import type { Grade } from "../../../scripts/cast.ts"
import { cast, chromaIn, gradeOf } from "../../../scripts/cast.ts"
import type { Daypart, SkyCondition, SkyPaletteName } from "../../../src/sky.ts"

/** A way of grading a picture, for the deck to show one against another. */
export type Way = {
	/** `now` as the library has it, `more` as proposed, or a share of 100. */
	color: number | `more` | `now`
	/**
	 * How light white is, in hundredths of Oklab lightness, or `page` for the
	 * page's own color. It is the page's at dawn all the same, unless `dawn`.
	 */
	white: number | `page`
	/** Whether a brighter white leans to the sun, or to the sky's own tint. */
	warm: boolean
	dawn?: boolean
}

export const NOW: Way = { color: `now`, white: `page`, warm: false }
/** What the round proposes, on every card but where the card asks. */
export const MORE: Way = { color: `more`, white: 97, warm: true }

/**
 * What the dull skies would let a picture keep: a color in the sky's own
 * hues, and then in any other. The weathers stay in the order they were in.
 */
const KEPT: Partial<Record<SkyPaletteName, readonly [number, number]>> = {
	"cloudy-dawn": [0.78, 0.68],
	"cloudy-day": [0.84, 0.76],
	"rain-dawn": [0.84, 0.72],
	"rain-day": [0.88, 0.8],
	"snow-dawn": [0.9, 0.8],
	"snow-day": [0.94, 0.87],
}

/** The grade of a sky, some way. Dusk and night are left as they are. */
export function gradeIn(sky: SkyPaletteName, way: Way): Grade {
	const cut = sky.lastIndexOf(`-`)
	const daypart = sky.slice(cut + 1) as Daypart
	const grade = gradeOf(sky.slice(0, cut) as SkyCondition, daypart)
	if (daypart === `dusk` || daypart === `night`) return grade
	const [gain, floor] =
		typeof way.color === `number`
			? [way.color / 100, (way.color / 100) * 0.88]
			: (way.color === `more` && KEPT[sky]) || [grade.gain, grade.floor]
	const bright = way.white !== `page` && (daypart === `day` || way.dawn)
	const light = bright ? (way.white as number) / 100 : grade.light[0]
	// The tint goes as white nears white, or there would be no room for it.
	const left = Math.max(0, (1 - light) / (1 - grade.light[0]))
	return {
		...grade,
		gain,
		floor,
		light: !bright
			? grade.light
			: way.warm
				? [light, 0.001, 0.01]
				: [light, grade.light[1] * left, grade.light[2] * left],
	}
}

/** Reds, yellows, greens, blues and a skin: what a photograph is made of. */
const ORDINARY = [
	`#c0392b`,
	`#e67e22`,
	`#e8b93c`,
	`#5a9e4b`,
	`#2f8f8a`,
	`#3a6ea5`,
	`#7d5ba6`,
	`#c08a6b`,
]

/** How much of its color a picture keeps, on average, out of 100. */
export function keeps(sky: SkyPaletteName, way: Way): number {
	const grade = gradeIn(sky, way)
	const shares = ORDINARY.map(
		(hex) => chromaIn(cast(hex, grade)) / chromaIn(hex),
	)
	return Math.round(
		(shares.reduce((sum, share) => sum + share, 0) / shares.length) * 100,
	)
}
