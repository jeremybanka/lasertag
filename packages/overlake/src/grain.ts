/* cspell:ignore dppx */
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

/** How many reference pixels one tile of grain is across. */
const TILE = 1280
/**
 * No picture is made larger than this. Two of them are kept, at four bytes
 * to the pixel, so this is some 13 megabytes at most. A denser screen keeps
 * the filter, and has a graphics card to work it out with.
 */
const LARGEST = 1280

let drawn = false
let made: string[] = []

/**
 * Draw the default grain once, and have every grain on the page use the
 * picture.
 *
 * Noise from a filter is worked out again wherever the browser paints it. On
 * a machine that paints without a graphics card, a page with grain behind it
 * then takes twice as long for every frame that anything moves in. A picture
 * of the same noise is only copied. `NoiseGrain` calls this by itself.
 *
 * It draws both halves at the size they are shown and sets `--grain-light`
 * and `--grain-dark` on the root element, a frame or two after it is called.
 * Until then, on a screen dense enough to need a picture over `LARGEST`
 * pixels across, and wherever a picture cannot be made or loaded, the filter
 * draws as before. A root that has its own `--grain-light` is left alone,
 * and so is any grain with options or a size of its own.
 */
export function drawGrainOnce(): void {
	if (drawn || typeof document === `undefined`) return
	drawn = true
	void draw(false)
}

async function draw(again: boolean): Promise<void> {
	const root = document.documentElement
	const ratio = window.devicePixelRatio
	// A window dragged to another screen, or zoomed, needs its grain again.
	window
		.matchMedia(`(resolution: ${ratio}dppx)`)
		.addEventListener(`change`, () => void draw(true), { once: true })
	const probe = document.createElement(`div`)
	probe.style.cssText = `position:absolute;visibility:hidden;width:calc(${TILE} * var(--rpx))`
	root.append(probe)
	const side = Math.round(probe.getBoundingClientRect().width * ratio)
	probe.remove()
	const theirs = getComputedStyle(root)
	const mine = made
	made = []
	await Promise.all(
		Object.entries(grainHalves()).map(async ([name, image]) => {
			const now = theirs.getPropertyValue(name).trim()
			if (now !== `` && !mine.some((url) => now.includes(url))) return
			root.style.removeProperty(name)
			if (side < 1 || side > LARGEST) return
			const url = await picture(image.slice(5, -2), side)
			if (url === null) return
			made.push(url)
			root.style.setProperty(name, `url("${url}")`)
			// A page may not be allowed to load what it has just made.
			const copy = new Image()
			copy.addEventListener(`error`, () => {
				if (root.style.getPropertyValue(name).includes(url)) {
					root.style.removeProperty(name)
				}
			})
			copy.src = url
		}),
	)
	for (const url of mine) URL.revokeObjectURL(url)
}

/**
 * The image at `source`, drawn `side` pixels square: where the copy is.
 * The copy is a bitmap as plain as they come, since nothing has to be
 * packed to make one, and packing noise takes long and saves nothing.
 */
async function picture(source: string, side: number): Promise<string | null> {
	try {
		const image = new Image()
		image.src = source
		await image.decode()
		const canvas = document.createElement(`canvas`)
		canvas.width = side
		canvas.height = side
		const context = canvas.getContext(`2d`, { willReadFrequently: true })
		if (context === null) return null
		context.drawImage(image, 0, 0, side, side)
		const pixels = new Uint32Array(
			context.getImageData(0, 0, side, side).data.buffer,
		)
		const HEADER = 54
		const file = new ArrayBuffer(HEADER + side * side * 4)
		const head = new DataView(file)
		head.setUint16(0, 0x4d42, true)
		head.setUint32(2, file.byteLength, true)
		head.setUint32(10, HEADER, true)
		head.setUint32(14, 40, true)
		head.setInt32(18, side, true)
		head.setInt32(22, side, true)
		head.setUint16(26, 1, true)
		head.setUint16(28, 32, true)
		head.setUint32(34, side * side * 4, true)
		// A bitmap's rows run from the bottom up, and blue comes before red.
		const body = new DataView(file, HEADER)
		for (let row = 0; row < side; row++) {
			const from = (side - 1 - row) * side
			for (let column = 0; column < side; column++) {
				const pixel = pixels[from + column] ?? 0
				body.setUint32(
					(row * side + column) * 4,
					(pixel & 0xff00ff00) |
						((pixel & 0xff) << 16) |
						((pixel >>> 16) & 0xff),
					true,
				)
			}
		}
		return URL.createObjectURL(new Blob([file], { type: `image/bmp` }))
	} catch {
		return null
	}
}
