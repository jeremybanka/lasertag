import type { AccentHue } from "../src/colorclock.ts"
import type { Palette } from "../src/palettes.ts"
import { PALETTES } from "../src/palettes.ts"
import chromata from "../src/tokens/chromata.json" with { type: "json" }

type Swatches = Record<AccentHue, Record<string, string>>

const loud = chromata.loud as Swatches
const muted = chromata.muted as Swatches

/**
 * Placeholder artwork for demos: a flat geometric composition in two hues of
 * the Colorclock, as an SVG data URI. No photographs ship with the library.
 *
 * `pale` draws it in tints, for artwork that sits under black text.
 */
export function art(
	a: AccentHue,
	b: AccentHue,
	wide = false,
	pale = false,
): string {
	const width = wide ? 960 : 400
	const [ground, disc, block, bar] = pale
		? [muted[a][`10`], loud[a][`30`], loud[b][`30`], muted[b][`20`]]
		: [muted[a].k, loud[a][`60`], loud[b][`60`], muted[b][`40`]]
	const svg = [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 400" preserveAspectRatio="xMidYMid slice">`,
		`<rect width="${width}" height="400" fill="${ground}"/>`,
		`<circle cx="${width * 0.68}" cy="150" r="170" fill="${disc}"/>`,
		`<rect x="${width * 0.08}" y="210" width="${width * 0.5}" height="190" fill="${block}"/>`,
		`<rect x="${width * 0.4}" y="90" width="${width * 0.12}" height="310" fill="${bar}"/>`,
		`</svg>`,
	].join(``)
	return `data:image/svg+xml,${encodeURIComponent(svg)}`
}

/**
 * Whether the story is being shown in a light palette. Artwork that carries
 * text, as a panorama's does, has to follow the page: an application would
 * pick its image to suit the palette it runs in.
 */
export function onLightPage(): boolean {
	const name = document.documentElement.dataset[`palette`]
	// With no palette named, the page is a cloudy sky, dark unless the system is light.
	if (name === undefined) {
		return matchMedia(`(prefers-color-scheme: light)`).matches
	}
	const palettes: Record<string, Palette> = PALETTES
	return palettes[name]?.scheme === `light`
}
