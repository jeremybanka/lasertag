/**
 * Grain: the fine noise atom.io.fyi and the atom.io devtools lay over their
 * surfaces. It is one SVG, a rectangle run through `feTurbulence`, tiled and
 * blended with whatever is under it.
 *
 * The defaults here are that recipe exactly: fractal noise at a base
 * frequency of 0.65 over three octaves, stitched so the tile repeats, drawn
 * 2048 units square and shown 1024 pixels square.
 */
export type GrainOptions = {
	/** `feTurbulence`'s base frequency. Lower is coarser. */
	frequency?: number | undefined
	/** How many octaves of detail are summed. */
	octaves?: number | undefined
	/** Grey grain instead of the recipe's colored speckle. */
	mono?: boolean | undefined
}

const images = new Map<string, string>()

/**
 * The grain as a `url(...)` value for `background-image` or `--grain-image`.
 * With no options it is the tile `NoiseGrain` already uses.
 */
export function grainImage(options: GrainOptions = {}): string {
	const key = JSON.stringify(options)
	const known = images.get(key)
	if (known) return known
	const svg = [
		`<svg viewBox='0 0 2048 2048' xmlns='http://www.w3.org/2000/svg'>`,
		`<filter id='grain'>`,
		`<feTurbulence type='fractalNoise' baseFrequency='${options.frequency ?? 0.65}' numOctaves='${options.octaves ?? 3}' stitchTiles='stitch'/>`,
		options.mono ? `<feColorMatrix type='saturate' values='0'/>` : ``,
		`</filter>`,
		`<rect width='100%' height='100%' filter='url(#grain)'/>`,
		`</svg>`,
	].join(``)
	const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
	images.set(key, image)
	return image
}
