import type { Grade } from "../../../scripts/cast.ts"
import {
	cast,
	castSignal,
	chromaIn,
	gradeOf,
	hueOf,
} from "../../../scripts/cast.ts"
import {
	blend,
	contrast,
	fromLab,
	inGamut,
	legible,
	parseHex,
	relit,
	toHex,
	toLab,
} from "../../../scripts/color.ts"
import { SHAPE_CONTRAST, TEXT_CONTRAST } from "../../../scripts/principles.ts"
import type { Palette } from "../../../src/palettes.ts"
import type { Daypart, SkyCondition, SkyPaletteName } from "../../../src/sky.ts"
import { SKIES } from "../../../src/sky.ts"

/** The four stages of the work, which are the moon's four colors. */
export type Stage = `albedo` | `citrinitas` | `nigredo` | `rubedo`

/** Lunacycle's colors, as it has them. */
export const LUNACYCLE: Record<Stage, string> = {
	nigredo: `#61616b`,
	albedo: `#406abf`,
	citrinitas: `#bf9f40`,
	rubedo: `#bf5540`,
}

/**
 * Its red is the hue of an error to within three degrees. Turned to this hue,
 * with a fifth of its color given up, it stands twice as far from one in the
 * sky where they are nearest. Any further and a night would leave it grey,
 * since a night keeps nothing that leans to blue.
 */
export const WINE = { hue: 14, keeps: 0.8 } as const

export const MOON: Record<Stage, string> = {
	...LUNACYCLE,
	rubedo: turned(LUNACYCLE.rubedo, WINE.hue, WINE.keeps),
}

/** A color of the same lightness at another hue, with a share of its chroma. */
export function turned(hex: string, degrees: number, keeps = 1): string {
	const [lightness] = toLab(parseHex(hex))
	const angle = (degrees * Math.PI) / 180
	const chroma = chromaIn(hex) * keeps
	for (let keep = 1; keep > 0; keep -= 0.02) {
		const rgb = fromLab([
			lightness,
			chroma * keep * Math.cos(angle),
			chroma * keep * Math.sin(angle),
		])
		if (inGamut(rgb)) return toHex(rgb)
	}
	return hex
}

/** How the accent answers to a night, a grey and the page. */
export type Ways = {
	/** What a blue does at night: goes the grey of it, silver, or stays blue. */
	night?: `blue` | `grey` | `silver`
	/** What an accent with no color in it is drawn in: itself, or the ink. */
	grey?: `ink` | `itself`
	/** As the sky casts it, or the very color that was chosen. */
	cast?: boolean
	/** Whether tiles take it too, or keep the sky's own color. */
	tiles?: boolean
}

export type Accent = {
	/** The accent as a surface with text on it, and that text. */
	tile: string
	onTile: string
	/** The part of a control that is on, and text on that. */
	fill: string
	onFill: string
	/** The accent as text and strokes. */
	text: string
}

const MARGIN = 1.02
/** A color with less chroma than this has no hue to speak of. */
const NEUTRAL = 0.03
const YELLOW = (degrees: number): boolean => degrees > 55 && degrees < 135

function gradeNamed(name: SkyPaletteName): Grade {
	const split = name.lastIndexOf(`-`)
	return gradeOf(
		name.slice(0, split) as SkyCondition,
		name.slice(split + 1) as Daypart,
	)
}

/** The nearest lightness to this color's own where both contrasts hold. */
function solved(
	hex: string,
	page: string,
	onTiles: readonly string[],
): { ground: string; on: string } {
	const [start] = toLab(parseHex(hex))
	let best: { ground: string; on: string; away: number } | undefined
	for (let lightness = 0.25; lightness <= 0.95; lightness += 0.0025) {
		const ground = relit(hex, lightness)
		if (contrast(ground, page) < SHAPE_CONTRAST * MARGIN) continue
		const on = onTiles.find(
			(text) => contrast(text, ground) >= TEXT_CONTRAST * MARGIN,
		)
		if (on === undefined) continue
		const away = Math.abs(lightness - start)
		if (best === undefined || away < best.away) best = { ground, on, away }
	}
	if (best === undefined) throw new Error(`${hex} cannot be read on ${page}`)
	return best
}

/** An accent in the light of a sky, with every contrast held. */
export function accentIn(
	chosen: string,
	name: SkyPaletteName,
	ways: Ways = {},
): Accent {
	const palette: Palette = SKIES[name]
	const { page, ink, tile, onTile } = palette
	const night = name.endsWith(`-night`)
	const dark = palette.scheme === `dark`
	const [tileL] = toLab(parseHex(tile))
	const grey = chromaIn(chosen) < NEUTRAL
	const blue = !grey && Math.sin((hueOf(chosen) * Math.PI) / 180) < -0.2
	let color = (ways.cast ?? true) ? cast(chosen, gradeNamed(name)) : chosen
	if (night && blue) {
		if (ways.night === `blue`) color = relit(chosen, 0.55, 0.6)
		if ((ways.night ?? `silver`) === `silver`) {
			// The moon's own white: the ink, a step back from being text.
			const silver = blend(page, ink, 0.78)
			return {
				tile: relit(silver, tileL),
				onTile,
				fill: silver,
				onFill: page,
				text: silver,
			}
		}
	}
	// A tile is as light as this sky's own are, so that Start is no louder.
	const surface = solved(relit(color, tileL), page, [onTile])
	// Yellows are only themselves when they are light, with dark text on them,
	// which a dark page has room for and a light one has not.
	const control =
		dark && !grey && YELLOW(hueOf(chosen))
			? solved(color, page, [page])
			: surface
	return {
		tile: surface.ground,
		onTile: surface.on,
		fill: control.ground,
		onFill: control.on,
		// What has no color is told by weight instead, in the ink.
		text:
			grey && (ways.grey ?? `ink`) === `ink`
				? ink
				: legible(color, page, TEXT_CONTRAST),
	}
}

/** The sky's own, which is what every accent is today. */
export function skysOwn(name: SkyPaletteName): Accent {
	const { page, tile, onTile }: Palette = SKIES[name]
	return {
		tile,
		onTile,
		fill: tile,
		onFill: onTile,
		text: legible(tile, page, TEXT_CONTRAST),
	}
}

/** The tokens an accent takes the place of, as declarations. */
export function accentTokens(
	accent: Accent,
	name: SkyPaletteName,
	{ tiles = true }: Ways = {},
): string {
	const { scheme }: Palette = SKIES[name]
	const dark = scheme === `dark`
	const [lightness] = toLab(parseHex(accent.text))
	const { tile, onTile } = accent
	const depths = dark
		? ([
				[`#000000`, 0.45],
				[`#000000`, 0.28],
				[`#000000`, 0.1],
				[`#ffffff`, 0.06],
			] as const)
		: ([
				[`#ffffff`, 0.16],
				[`#000000`, 0.08],
				[`#000000`, 0.2],
				[`#000000`, 0.34],
			] as const)
	const lines = [
		`--color-accent: ${accent.text};`,
		`--color-accent-soft: ${relit(accent.text, Math.min(lightness + 0.12, 0.97))};`,
		`--color-accent-hard: ${legible(accent.text, `#ececec`, TEXT_CONTRAST)};`,
		`--color-link: ${accent.text};`,
		`--color-fill: ${accent.fill};`,
		`--color-on-fill: ${accent.onFill};`,
	]
	if (tiles)
		lines.push(
			`--color-tile: ${tile};`,
			`--color-on-tile: ${onTile};`,
			...(dark
				? [`--color-sky-tile: ${tile};`, `--color-on-sky-tile: ${onTile};`]
				: []),
			...depths.map(
				([over, share], at) =>
					`--sky-tile-${at + 1}: ${legible(blend(tile, over, share), onTile, TEXT_CONTRAST + 0.08)};`,
			),
		)
	return lines.join(`\n`)
}

/** What an error is in a sky. */
export function errorIn(name: SkyPaletteName): string {
	const { page }: Palette = SKIES[name]
	return legible(castSignal(`#ed1c24`, gradeNamed(name)), page, TEXT_CONTRAST)
}

/** How far a color stands from an error in the sky where it is nearest one. */
export function fromError(chosen: string): number {
	return Math.min(
		...(Object.keys(SKIES) as SkyPaletteName[]).map((name) =>
			distance(accentIn(chosen, name).text, errorIn(name)),
		),
	)
}

/** How far apart two colors look, in Oklab. */
export function distance(a: string, b: string): number {
	const [x, y] = [toLab(parseHex(a)), toLab(parseHex(b))]
	return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2])
}
