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
