import { atomFamily } from "atom.io"

/**
 * A `DataChart`: the size its plot was last measured at, in CSS pixels, and the
 * plot's type size; the category being read out, or `null` for the last;
 * and whether it is showing its numbers as a table instead.
 */
export type DataChartState = {
	width: number
	height: number
	font: number
	at: number | null
	table: boolean
}

/** State for each `DataChart`, keyed by the chart's name or its own id. */
export const dataChartAtoms = atomFamily<DataChartState, string>({
	key: `overlakeDataChart`,
	default: { width: 0, height: 0, font: 16, at: null, table: false },
})

/**
 * How many series a chart tells apart by color. The five colors were
 * checked for color-blind separation and contrast on the dark pages and on
 * the grey light ones; a sixth series would need a hue that passes too.
 */
export const SERIES_LIMIT = 5

const STEPS = [1, 2, 2.5, 5, 10]

/**
 * Round ticks for a value axis that takes in `min` and `max` and always
 * zero, about `count` steps apart: 0, 250, 500, 750; or 0, 2,000, 4,000.
 */
export function niceTicks(min: number, max: number, count = 4): number[] {
	const low = Math.min(0, min)
	const high = Math.max(0, max)
	if (low === high) return [0, 1]
	const rough = (high - low) / count
	const power = 10 ** Math.floor(Math.log10(rough))
	const step = (STEPS.find((each) => each * power >= rough) ?? 10) * power
	const first = Math.floor(low / step)
	const last = Math.ceil(high / step)
	return Array.from({ length: last - first + 1 }, (_, index) =>
		Number(((first + index) * step).toPrecision(12)),
	)
}

const FULL = new Intl.NumberFormat(`en-US`)
const COMPACT = new Intl.NumberFormat(`en-US`, {
	notation: `compact`,
	maximumFractionDigits: 1,
})

/**
 * The ticks as the axis writes them: in full under 10,000, and all of them
 * compact (0, 10K, 20K) on an axis that reaches it.
 */
export function tickTexts(ticks: readonly number[]): string[] {
	const reach = Math.max(...ticks.map(Math.abs))
	return ticks.map((tick) =>
		reach >= 10_000 ? COMPACT.format(tick) : FULL.format(tick),
	)
}

/**
 * Which of `count` categories, laid side by side from `left` in bands
 * `band` wide, is nearest to `x`.
 */
export function nearestCategory(
	x: number,
	left: number,
	band: number,
	count: number,
): number {
	if (count === 0 || band <= 0) return 0
	return Math.min(Math.max(Math.floor((x - left) / band), 0), count - 1)
}
