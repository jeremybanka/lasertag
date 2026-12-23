import type { AccentHue } from "./colorclock.ts"
import { COLORCLOCK } from "./colorclock.ts"
import type { MoonStage } from "./moon.ts"
import { moonStage } from "./moon.ts"

/**
 * The hues a person may choose for an accent: the colorclock's, but for red.
 * Red is what an error is, and an accent must never read as one. Pink is the
 * one nearest it, so its color is held down (see `scripts/accents.ts`).
 */
export const ACCENT_HUES = COLORCLOCK.filter(
	(hue): hue is Exclude<AccentHue, `red`> => hue !== `red`,
)

/**
 * What a person can have for an accent: the moon's color, which changes with
 * its phase; one hue; or none, which leaves it to the sky's own tile color.
 */
export type AccentChoice = Exclude<AccentHue, `red`> | `moon` | `none`

export const ACCENT_CHOICES: readonly AccentChoice[] = [
	`moon`,
	`none`,
	...ACCENT_HUES,
]

/** What `data-accent` can say: a hue, a stage of the moon, or none. */
export type AccentName = Exclude<AccentChoice, `moon`> | MoonStage

/** The accent a choice comes to at a time. */
export function accentAt(choice: AccentChoice, time: number): AccentName {
	return choice === `moon` ? moonStage(time) : choice
}
