/**
 * The Colorclock: twelve evenly spaced hues, clockwise from twelve o'clock.
 * Adjacent hues are a half-step apart, like notes of the chromatic scale.
 */
export const COLORCLOCK = [
	`yellow`,
	`orange`,
	`red`,
	`pink`,
	`magenta`,
	`violet`,
	`indigo`,
	`blue`,
	`cyan`,
	`teal`,
	`green`,
	`lime`,
] as const

export type AccentHue = (typeof COLORCLOCK)[number]

/** Hue structures, as steps around the Colorclock from a root hue. */
export const HUE_STRUCTURES = {
	opposition: [0, 6],
	trine: [0, 4, 8],
	square: [0, 3, 6, 9],
	trio: [0, 3, 7],
	trifecta: [0, 3, 6],
	pentatonic: [0, 2, 5, 7, 10],
	heptatonic: [0, 2, 3, 5, 7, 9, 10],
} as const

export type HueStructure = keyof typeof HUE_STRUCTURES

/** The hues of a structure built on `root`, in clockwise order. */
export function chord(root: AccentHue, structure: HueStructure): AccentHue[] {
	const start = COLORCLOCK.indexOf(root)
	return HUE_STRUCTURES[structure].map(
		(steps) => COLORCLOCK[(start + steps) % 12] as AccentHue,
	)
}
