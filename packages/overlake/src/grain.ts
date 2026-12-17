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
	/**
	 * Only the `light` or the `dark` half of the noise, on black: how far each
	 * point is over or under the average, with about half of its color. Adding
	 * one and taking away the other grains a surface and keeps its color.
	 */
	half?: `dark` | `light` | undefined
}

/** The recipe's own average and spread, measured, in 0 to 1 sRGB. */
const RAW = { mean: 0.7293, spread: 0.083 }
const GAIN = 3
const COLOR = 0.46
const WEIGHTS = [0.299, 0.587, 0.114] as const

/** How much of each raw channel goes into each channel of a half. */
function halfRows(color: number): number[][] {
	return WEIGHTS.map((_, row) =>
		WEIGHTS.map(
			(weight, column) =>
				GAIN * ((1 - color) * weight + (row === column ? color : 0)),
		),
	)
}

/**
 * How far the two halves spread a surface's lightness at full strength, if
 * `slope` is how fast its lightness changes with each channel.
 */
export function grainSpread(slope: readonly number[]): number {
	const rows = halfRows(COLOR)
	const reach = WEIGHTS.map((_, column) =>
		rows.reduce(
			(sum, row, at) => sum + (slope[at] ?? 0) * (row[column] ?? 0),
			0,
		),
	)
	return RAW.spread * Math.hypot(...reach)
}

function halfMatrix(half: `dark` | `light`, mono: boolean): string {
	const sign = half === `light` ? 1 : -1
	const rows = halfRows(mono ? 0 : COLOR).map((row) =>
		[...row, 0, -GAIN * RAW.mean]
			.map((value) => (sign * value).toFixed(4))
			.join(` `),
	)
	return `<feColorMatrix color-interpolation-filters='sRGB' values='${rows.join(` `)} 0 0 0 0 1'/>`
}

const images = new Map<string, string>()

/**
 * The grain as a `url(...)` value for `background-image`.
 * With no options it is the recipe as it comes.
 */
export function grainImage(options: GrainOptions = {}): string {
	const key = JSON.stringify(options)
	const known = images.get(key)
	if (known) return known
	const svg = [
		`<svg viewBox='0 0 2048 2048' xmlns='http://www.w3.org/2000/svg'>`,
		`<filter id='grain'>`,
		`<feTurbulence type='fractalNoise' baseFrequency='${options.frequency ?? 0.65}' numOctaves='${options.octaves ?? 3}' stitchTiles='stitch'/>`,
		options.half
			? halfMatrix(options.half, options.mono ?? false)
			: options.mono
				? `<feColorMatrix type='saturate' values='0'/>`
				: ``,
		`</filter>`,
		`<rect width='100%' height='100%' filter='url(#grain)'/>`,
		`</svg>`,
	].join(``)
	const image = `url("data:image/svg+xml,${encodeURIComponent(svg)}")`
	images.set(key, image)
	return image
}

/**
 * Both halves of a grain, as the custom properties `NoiseGrain` reads. Set
 * them on an element to give every grain inside it these options.
 */
export function grainHalves(options: Omit<GrainOptions, `half`> = {}): {
	"--grain-light": string
	"--grain-dark": string
} {
	return {
		"--grain-light": grainImage({ ...options, half: `light` }),
		"--grain-dark": grainImage({ ...options, half: `dark` }),
	}
}
