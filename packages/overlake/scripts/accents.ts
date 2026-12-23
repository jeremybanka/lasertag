/**
 * What each accent comes to in each sky. A color somebody chose, or the
 * moon's, goes through the sky's grade and is then set as light or dark as it
 * has to be there: as text, and as a fill with text on it.
 */
import type { AccentName } from "../src/accent.ts"
import { ACCENT_HUES } from "../src/accent.ts"
import type { MoonStage } from "../src/moon.ts"
import { MOON_STAGES } from "../src/moon.ts"
import type { Palette } from "../src/palettes.ts"
import chromata from "../src/tokens/chromata.json" with { type: "json" }
import type { Grade } from "./cast.ts"
import { cast, chromaIn, hueOf } from "./cast.ts"
import {
	blend,
	contrast,
	fromLab,
	legible,
	parseHex,
	relit,
	toHex,
	toLab,
} from "./color.ts"
import { SHAPE_CONTRAST, TEXT_CONTRAST } from "./principles.ts"

/** Oklch to hex, for a color a screen can show. */
function oklch(lightness: number, chroma: number, hue: number): string {
	const angle = (hue * Math.PI) / 180
	return toHex(
		fromLab([lightness, chroma * Math.cos(angle), chroma * Math.sin(angle)]),
	)
}

/**
 * Pink, held down: well round from red toward magenta, and with a little over
 * half the color the colorclock's has. An accent must never read as an error,
 * and this is the one that could. No other hue needs its color held.
 */
const PINK = oklch(0.6, 0.141, 350)

/** The moon's colors, from lunacycle. Its red is ours to change, for the same reason. */
const MOON: Record<MoonStage, string> = {
	nigredo: `#61616b`,
	albedo: oklch(0.533, 0.141, 260),
	citrinitas: `#bf9f40`,
	rubedo: PINK,
}

/** Every accent there is, but for none, as itself: in no light at all. */
export const ACCENTS = {
	...MOON,
	...Object.fromEntries(
		ACCENT_HUES.map((hue) => [
			hue,
			hue === `pink` ? PINK : chromata.true[hue].hex,
		]),
	),
} as Record<Exclude<AccentName, `none`>, string>

export const ACCENT_NAMES: readonly AccentName[] = [
	`none`,
	...MOON_STAGES,
	...ACCENT_HUES,
]

/**
 * Which ink a fill takes. A yellow is only itself when it is light, so on a
 * dark page it carries dark text; and at night a blue is silver, which is
 * light too. Everything else carries what a tile does.
 */
export type FillInk = `on-blue` | `on-tile` | `on-yellow`

/** An accent with less color than this has no hue to speak of. */
const NEUTRAL = 0.03

export function inkOf(name: AccentName): FillInk {
	if (name === `none` || chromaIn(ACCENTS[name]) < NEUTRAL) return `on-tile`
	const hue = hueOf(ACCENTS[name])
	if (hue > 55 && hue < 135) return `on-yellow`
	// Up to where a night starts to find some red in it: see `cast.ts`.
	if (hue > 180 && hue < 320) return `on-blue`
	return `on-tile`
}

/** The text on each kind of fill, in a sky. */
export function fillInks(
	{ scheme, page, onTile }: Palette,
	night: boolean,
): Record<FillInk, string> {
	return {
		"on-tile": onTile,
		"on-yellow": scheme === `dark` ? page : onTile,
		"on-blue": night ? page : onTile,
	}
}

/** How far past each contrast a fill has to stand. */
const MARGIN = 1.02

/** The color at the lightness nearest its own where a fill can be read. */
function filled(hex: string, page: string, ink: string): string {
	const [own] = toLab(parseHex(hex))
	let best: string | undefined
	let least = Infinity
	for (let lightness = 0.25; lightness <= 0.95; lightness += 0.0025) {
		const away = Math.abs(lightness - own)
		if (away >= least) continue
		const fill = relit(hex, lightness)
		if (
			contrast(fill, page) >= SHAPE_CONTRAST * MARGIN &&
			contrast(ink, fill) >= TEXT_CONTRAST * MARGIN
		) {
			best = fill
			least = away
		}
	}
	if (best === undefined) throw new Error(`no fill of ${hex} on ${page}`)
	return best
}

/** How much of the ink there is in the silver a blue is at night. */
const SILVER = 0.78

/** An accent in a sky: as text and strokes on the page, and as a fill. */
export function accentIn(
	name: Exclude<AccentName, `none`>,
	palette: Palette,
	grade: Grade,
): { text: string; fill: string } {
	const { page, ink, tile } = palette
	const night = grade.warm
	const kind = inkOf(name)
	const on = fillInks(palette, night)[kind]
	if (night && kind === `on-blue`) {
		const silver = blend(page, ink, SILVER)
		return { text: silver, fill: silver }
	}
	const color = cast(ACCENTS[name], grade)
	// A fill that carries a tile's text is as light as this sky's tiles are.
	const [tileL] = toLab(parseHex(tile))
	const start = on === palette.onTile ? relit(color, tileL) : color
	return {
		// With no color in it, an accent is told by weight: it is the ink.
		text:
			chromaIn(ACCENTS[name]) < NEUTRAL
				? ink
				: legible(color, page, TEXT_CONTRAST),
		fill: filled(start, page, on),
	}
}

/**
 * What the accents in a palette's tokens break of the first principle. Each
 * is text on the page, a shape on the page and a ground for its own text, and
 * its darker one is text on a field being edited.
 */
export function accentViolations(
	name: string,
	tokens: Record<string, string>,
): string[] {
	const problems: string[] = []
	const need = (what: string, a: string, b: string, ratio: number): void => {
		const measured = contrast(a, b)
		if (measured < ratio)
			problems.push(
				`${name}: ${what} (${a} on ${b}) is ${measured.toFixed(2)} to 1, under ${ratio}`,
			)
	}
	const at = (token: string): string => {
		const color = tokens[token]
		if (color === undefined) throw new Error(`${name} has no ${token}`)
		return color
	}
	for (const accent of ACCENT_NAMES) {
		const text = at(`--accent-${accent}`)
		const fill = at(`--accent-${accent}-fill`)
		const kind = inkOf(accent)
		const on = at(kind === `on-tile` ? `--color-on-tile` : `--accent-${kind}`)
		need(`${accent} as text`, text, at(`--bg-color`), TEXT_CONTRAST)
		need(`${accent} as a fill`, fill, at(`--bg-color`), SHAPE_CONTRAST)
		need(`text on ${accent}`, on, fill, TEXT_CONTRAST)
		need(
			`dark ${accent}`,
			at(`--accent-${accent}-hard`),
			at(`--field-edit-color`),
			TEXT_CONTRAST,
		)
	}
	return problems
}
