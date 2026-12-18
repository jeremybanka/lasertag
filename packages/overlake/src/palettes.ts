import { SKIES } from "./sky.ts"

/**
 * Palettes: whole-screen color schemes. Set one on any element with
 * `data-palette="rain-dusk"` and everything inside it follows. With no
 * palette, the page is a cloudy sky, by day or by night as the system prefers.
 *
 * Each palette is four colors. `scripts/generate-tokens.node.ts` works the
 * rest of the tokens out from them, into `tokens/palettes.css`.
 */
export type Palette = {
	/** Whether the page is dark or light. */
	scheme: `dark` | `light`
	/** The ground. */
	page: string
	/** Text and strokes on the ground. */
	ink: string
	/** Tiles and the other surfaces that carry content. */
	tile: string
	/** Text on a tile. */
	onTile: string
	/** Where the colors were read. */
	source: string
}

/** The skies are the palettes: one for each weather at each part of the day. */
export const PALETTES = SKIES

export type PaletteName = keyof typeof PALETTES

export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[]
