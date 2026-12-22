import { ditherPath } from "./dither.ts"

/** How many cells a pixel icon is, each way. */
export const PIXEL_CELLS = 7

/**
 * The pixel icons, a cell to a character. Every stroke is two cells wide or
 * more: a line of single cells going aslant touches only at its corners, and
 * would come apart as they are rounded.
 */
export const PIXEL_ART = {
	error: [
		`##...##`,
		`###.###`,
		`.#####.`,
		`..###..`,
		`.#####.`,
		`###.###`,
		`##...##`,
	],
	warning: [
		`...#...`,
		`..###..`,
		`..#.#..`,
		`.##.##.`,
		`.#####.`,
		`###.###`,
		`#######`,
	],
	success: [
		`.......`,
		`.....##`,
		`....###`,
		`##.###.`,
		`#####..`,
		`.###...`,
		`..#....`,
	],
	presence: [
		`.......`,
		`..###..`,
		`.#####.`,
		`.#####.`,
		`.#####.`,
		`..###..`,
		`.......`,
	],
} satisfies Record<string, readonly string[]>

export type PixelIconName = keyof typeof PIXEL_ART

export const PIXEL_ICON_NAMES = Object.keys(PIXEL_ART) as PixelIconName[]

function pathOf(art: readonly string[]): string {
	return ditherPath({
		columns: PIXEL_CELLS,
		rows: PIXEL_CELLS,
		bounded: true,
		cells: art.map((row) => Array.from(row, (cell) => cell === `#`)),
	})
}

/** Each as a path, one unit to a cell, melted together as a sigil is. */
export const PIXEL_ICON_PATHS: Readonly<Record<PixelIconName, string>> = {
	error: pathOf(PIXEL_ART.error),
	warning: pathOf(PIXEL_ART.warning),
	success: pathOf(PIXEL_ART.success),
	presence: pathOf(PIXEL_ART.presence),
}
