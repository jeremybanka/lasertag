/**
 * Fixed palettes: whole-screen color schemes that are not chords of the
 * Colorclock. Set one on any element with `data-palette="kim-orange"` and
 * everything inside it follows. With no palette, the Colorclock is in charge
 * and `data-accent` picks its hue.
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

export const PALETTES = {
	/** Windows Phone 7's default accent on its dark theme. */
	"wp-blue": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#1ba1e2`,
		onTile: `#ffffff`,
		source: `Windows Phone 7 dark theme, accent "blue"`,
	},
	"wp-green": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#339933`,
		onTile: `#ffffff`,
		source: `Windows Phone 7 dark theme, accent "green"`,
	},
	/*
	 * The six themes on the "New palette" slide of Andrew Kim's "The Next
	 * Microsoft" (2012), in the order he drew them. He published no values;
	 * these were sampled from the slide.
	 */
	"kim-grey": {
		scheme: `light`,
		page: `#bcbcbc`,
		ink: `#000000`,
		tile: `#dcdcdc`,
		onTile: `#000000`,
		source: `Andrew Kim, "The Next Microsoft", new palette 1`,
	},
	"kim-charcoal": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#262626`,
		onTile: `#ffffff`,
		source: `Andrew Kim, "The Next Microsoft", new palette 2`,
	},
	"kim-orange": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#ff420a`,
		onTile: `#ffffff`,
		source: `Andrew Kim, "The Next Microsoft", new palette 3`,
	},
	"kim-lime": {
		scheme: `light`,
		page: `#bcbcbc`,
		ink: `#000000`,
		tile: `#cbff00`,
		onTile: `#000000`,
		source: `Andrew Kim, "The Next Microsoft", new palette 4`,
	},
	"kim-cyan": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#7bddea`,
		onTile: `#ffffff`,
		source: `Andrew Kim, "The Next Microsoft", new palette 5`,
	},
	"kim-navy": {
		scheme: `dark`,
		page: `#000000`,
		ink: `#ffffff`,
		tile: `#14285b`,
		onTile: `#ffffff`,
		source: `Andrew Kim, "The Next Microsoft", new palette 6`,
	},
} as const satisfies Record<string, Palette>

export type PaletteName = keyof typeof PALETTES

export const PALETTE_NAMES = Object.keys(PALETTES) as PaletteName[]
