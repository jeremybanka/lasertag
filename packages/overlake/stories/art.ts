import type { AccentHue } from "../src/colorclock.ts"
import chromata from "../src/tokens/chromata.json" with { type: "json" }

type Swatches = Record<AccentHue, Record<string, string>>

const loud = chromata.loud as Swatches
const muted = chromata.muted as Swatches

/**
 * Placeholder artwork for demos: a flat geometric composition in two hues of
 * the Colorclock, as an SVG data URI. No photographs ship with the library.
 */
export function art(a: AccentHue, b: AccentHue, wide = false): string {
	const width = wide ? 960 : 400
	const svg = [
		`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} 400" preserveAspectRatio="xMidYMid slice">`,
		`<rect width="${width}" height="400" fill="${muted[a].k}"/>`,
		`<circle cx="${width * 0.68}" cy="150" r="170" fill="${loud[a][`60`]}"/>`,
		`<rect x="${width * 0.08}" y="210" width="${width * 0.5}" height="190" fill="${loud[b][`60`]}"/>`,
		`<rect x="${width * 0.4}" y="90" width="${width * 0.12}" height="310" fill="${muted[b][`40`]}"/>`,
		`</svg>`,
	].join(``)
	return `data:image/svg+xml,${encodeURIComponent(svg)}`
}
