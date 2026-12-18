/**
 * Which weight a size of type takes, so that strokes stay about as thick as
 * the text's own whatever the size. Segnavia has one axis, weight, from 100
 * to 700, and this spends it on that: large type is light because it is
 * large, and not because light is a style.
 *
 * Three sizes are given and the rest follows. Text is 400 at the `normal`
 * size. A page's title, at `extra-extra-large`, is 200. Only `huge` is the
 * lightest the typeface has. So a stroke does thicken as type grows, but
 * far more slowly than the type does. A size between two of the three takes
 * the weight whose stem is as thick as a line drawn between their strokes
 * would be there. A size under `small` takes the weights of `small`, since
 * smaller than that a stroke has no thinner to go.
 *
 * Strong type, for a button, a label or a row that is unread, is half again
 * as thick as plain type of its size.
 */

/** Sizes in rpx, as `tokens/metrics.css` gives them. */
export const SIZES = {
	small: 18.667,
	normal: 20,
	medium: 22.667,
	"medium-large": 25.333,
	large: 32,
	"extra-large": 42.667,
	"extra-extra-large": 72,
	huge: 186.667,
} as const

export type SizeName = keyof typeof SIZES

/**
 * How thick Segnavia's stem is at each weight, as a share of the type size:
 * the upright of a lower-case l, measured in a browser at 600 px.
 */
const STEMS: readonly [weight: number, stem: number][] = [
	[100, 0.0183],
	[150, 0.025],
	[200, 0.0283],
	[250, 0.035],
	[300, 0.0417],
	[350, 0.0583],
	[400, 0.075],
	[450, 0.0817],
	[500, 0.09],
	[550, 0.1],
	[600, 0.1117],
	[650, 0.1217],
	[700, 0.1333],
]

/** The sizes whose weights are given, smallest first. */
const GIVEN: readonly { size: number; weight: number }[] = [
	{ size: SIZES.normal, weight: 400 },
	{ size: SIZES[`extra-extra-large`], weight: 200 },
	{ size: SIZES.huge, weight: 100 },
]
/** How much thicker strong type is than plain type of its size. */
const STRONG = 1.5

function stemAt(weight: number): number {
	for (let index = 1; index < STEMS.length; index++) {
		const [w0, s0] = STEMS[index - 1] as [number, number]
		const [w1, s1] = STEMS[index] as [number, number]
		if (weight <= w1) return s0 + ((s1 - s0) * (weight - w0)) / (w1 - w0)
	}
	return (STEMS.at(-1) as [number, number])[1]
}

function weightAt(stem: number): number {
	const [lightest, thinnest] = STEMS[0] as [number, number]
	if (stem <= thinnest) return lightest
	for (let index = 1; index < STEMS.length; index++) {
		const [w0, s0] = STEMS[index - 1] as [number, number]
		const [w1, s1] = STEMS[index] as [number, number]
		if (stem <= s1) return w0 + ((w1 - w0) * (stem - s0)) / (s1 - s0)
	}
	return (STEMS.at(-1) as [number, number])[0]
}

/** How thick plain type's stroke is at a size, in the size's own unit. */
function stroke(size: number): number {
	const first = GIVEN[0] as (typeof GIVEN)[number]
	const last = GIVEN.at(-1) as (typeof GIVEN)[number]
	if (size <= first.size) return stemAt(first.weight) * first.size
	if (size >= last.size) return stemAt(last.weight) * size
	for (let index = 1; index < GIVEN.length; index++) {
		const from = GIVEN[index - 1] as (typeof GIVEN)[number]
		const to = GIVEN[index] as (typeof GIVEN)[number]
		if (size > to.size) continue
		const along = Math.log(size / from.size) / Math.log(to.size / from.size)
		const [thin, thick] = [
			stemAt(from.weight) * from.size,
			stemAt(to.weight) * to.size,
		]
		return thin + (thick - thin) * along
	}
	return stemAt(last.weight) * size
}

/** The weight for type of a size in rpx, to the nearest five. */
export function weightFor(size: number, strong = false): number {
	const held = Math.max(size, SIZES.small)
	const stem = (stroke(held) * (strong ? STRONG : 1)) / held
	return Math.round(weightAt(stem) / 5) * 5
}
