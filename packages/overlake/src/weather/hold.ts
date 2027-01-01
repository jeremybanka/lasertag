import { fromLab, toLab } from "../oklab.ts"

type Rgb = readonly [number, number, number]

/**
 * How far a sky's light may go for ink to be read on it, whatever the
 * weather does: under `limit` for light ink, over it for dark.
 */
export type Hold = {
	light: boolean
	/** Relative luminance, as WCAG defines it. */
	limit: number
	/** The least light, for a surface that has to stand out from a dark page. */
	floor: number
	/** 1 holds all the way. Less while the ink itself is changing sides. */
	amount: number
	/** What a colorless cloud turns as it darkens. */
	shade: Rgb
}

/** Grain and raindrops land on both sides of the limit, so it is kept past. */
const MARGIN = 1.1

/** The same mild contrast the strongest wash has from the page. */
const DISTINCT = 1.5

const linear = (v: number): number =>
	v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4

export function luminance([r, g, b]: Rgb): number {
	return 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b)
}

/**
 * The hold that keeps every one of these inks at its ratio. The first is the
 * main one, and says which side of the light the sky goes to. Given a page,
 * a sky under light ink also stays lighter than that, if only just.
 */
export function holdFor(
	inks: readonly [ink: Rgb, ratio: number][],
	shade: Rgb,
	page?: Rgb,
): Hold {
	const [first] = inks
	const main = first ? luminance(first[0]) : 1
	// The middle grey, as far from black as from white by contrast.
	const side = Math.log((main + 0.05) / Math.sqrt(0.05 * 1.05))
	const light = side > 0
	const limits = inks.map(([ink, ratio]) => {
		const at = luminance(ink) + 0.05
		return light ? at / (ratio * MARGIN) - 0.05 : at * ratio * MARGIN - 0.05
	})
	const limit = light ? Math.min(...limits) : Math.max(...limits)
	// A palette fades into one with the other ink through a grey nothing can
	// be held to, so the sky is let go on the way and taken up again after.
	const ground = page ? luminance(page) : 1
	const least = DISTINCT * (ground + 0.05) - 0.05
	const top = Math.min(0.98, Math.max(0.002, limit))
	const sure = Math.min(1, Math.abs(side) / 0.6)
	return {
		light,
		limit: top,
		// On a light page a dark tile is distinct already.
		floor: light && least < top / 2 ? least : 0,
		amount: sure * sure * (3 - 2 * sure),
		shade,
	}
}

const clamp = (v: number): number => Math.min(1, Math.max(0, v))
const smooth = (from: number, to: number, v: number): number => {
	const t = clamp((v - from) / (to - from))
	return t * t * (3 - 2 * t)
}
/** Bends a light under a ceiling, leaving the lower half as it was. */
function knee(v: number, top: number): number {
	const from = top / 2
	return v < from
		? v
		: from + (top - from) * (1 - Math.exp(-(v - from) / (top - from)))
}

/**
 * One color of a sky, held, in linear light. It is the same as `held` in the
 * last pass of the moving sky, in `tone.ts`: change them together.
 */
function held(color: Rgb, hold: Hold): Rgb {
	const [r, g, b] = color
	const light = 0.2126 * r + 0.7152 * g + 0.0722 * b
	const bent = hold.light
		? Math.min(light, knee(light, hold.limit))
		: Math.max(light, 1 - knee(1 - light, 1 - hold.limit))
	const to = light + (Math.hypot(bent, hold.floor) - light) * hold.amount
	const [lightness, red, yellow] = toLab([r, g, b])
	const was = Math.cbrt(Math.max(light, 1e-5))
	const now = Math.cbrt(Math.max(to, 1e-5))
	const next =
		now + ((lightness * now) / was - now) * smooth(0.002, 0.03, light)
	let [a, c] = [red, yellow]
	if (now < was) {
		const vivid = smooth(0.06, 0.14, Math.hypot(a, c))
		const keep = 0.55 * Math.min(1, hold.limit / 0.12) * vivid
		const chroma = now / was + (1 - now / was) * keep
		const shade = hold.shade.map(linear) as [number, number, number]
		const [, shadeRed, shadeYellow] = toLab(shade)
		const grey = (1 - vivid) * Math.min(1, (1 - now / was) * 2.2)
		a = a * chroma + (shadeRed - a * chroma) * grey
		c = c * chroma + (shadeYellow - c * chroma) * grey
	}
	return fromLab([next, a, c]).map(clamp) as [number, number, number]
}

/** How much more a held rim or glint covers, as a power of what it left bare. */
const PRESENCE = 3

/**
 * What is on the glass gives up some of its color when it is held, and covers
 * more of the sky to make up for it. Ink reads on it all the same, as that is
 * in the color. This is how much of the sky each color covers, from 0 to 1.
 */
export function presence(color: Rgb, hold: Hold | null, cover: number): number {
	if (!hold) return cover
	const light = luminance(color)
	const past = hold.light ? light > hold.limit : light < hold.limit
	return past ? 1 - (1 - cover) ** (1 + (PRESENCE - 1) * hold.amount) : cover
}

/** Pixels as a canvas gives them, held in place. */
export function holdPixels(pixels: Uint8ClampedArray, hold: Hold): void {
	for (let at = 0; at < pixels.length; at += 4) {
		const color = held(
			[
				linear(pixels[at]! / 255),
				linear(pixels[at + 1]! / 255),
				linear(pixels[at + 2]! / 255),
			],
			hold,
		)
		for (const [channel, v] of color.entries())
			pixels[at + channel] =
				255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055)
	}
}
