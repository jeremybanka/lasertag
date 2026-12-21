import { atom, getState, selector, setState } from "atom.io"

import type { Metric, Point, Range } from "./ride-data.ts"
import {
	LINES,
	METRICS,
	RANGES,
	seriesOf,
	STATIONS,
	TICKETS,
	totalOf,
} from "./ride-data.ts"

export type Slice = { line?: string; station?: string; ticket?: string }

export const rideRangeAtom = atom<Range>({
	key: `rideRange`,
	default: `30 days`,
})
export const rideSliceAtom = atom<Slice>({ key: `rideSlice`, default: {} })
export const rideMetricAtom = atom<Metric>({
	key: `rideMetric`,
	default: `journeys`,
})
export const rideCompareAtom = atom<boolean>({
	key: `rideCompare`,
	default: true,
})

/** The point of the chart being read, by the pointer or the keys. */
export const rideReadingAtom = atom<number | undefined>({
	key: `rideReading`,
	default: undefined,
})

/** A tick every few seconds, for the count of who is riding now. */
export const rideTickAtom = atom<number>({ key: `rideTick`, default: 0 })

export const seriesSelector = selector<{ now: Point[]; before: Point[] }>({
	key: `rideSeries`,
	get: ({ get }) => {
		const metric = get(rideMetricAtom)
		const range = get(rideRangeAtom)
		const slice = get(rideSliceAtom)
		return {
			now: seriesOf(metric, range, slice),
			before: get(rideCompareAtom) ? seriesOf(metric, range, slice, 1) : [],
		}
	},
})

/** Every metric's figure for the range, and the one for the range before. */
export const figuresSelector = selector<
	{ metric: Metric; now: number; before: number }[]
>({
	key: `rideFigures`,
	get: ({ get }) => {
		const range = get(rideRangeAtom)
		const slice = get(rideSliceAtom)
		return METRICS.map((metric) => {
			const now = seriesOf(metric, range, slice)
			// Today so far, against the same hours of the day it is compared with.
			const before = seriesOf(metric, range, slice, 1).slice(0, now.length)
			return {
				metric,
				now: totalOf(metric, now),
				before: totalOf(metric, before),
			}
		})
	},
})

export type Part = `line` | `station` | `ticket`

/** How the journeys in view divide between the lines, stations or tickets. */
function breakdown(part: Part, names: [string, number][]) {
	return selector<{ name: string; value: number }[]>({
		key: `rideBreakdown-${part}`,
		get: ({ get }) => {
			const range = get(rideRangeAtom)
			const slice = get(rideSliceAtom)
			const chosen = slice[part]
			return names
				.filter(([name]) => chosen === undefined || name === chosen)
				.map(([name]) => ({
					name,
					value: totalOf(
						`journeys`,
						seriesOf(`journeys`, range, { ...slice, [part]: name }),
					),
				}))
				.sort((a, b) => b.value - a.value)
		},
	})
}

export const BREAKDOWNS = {
	line: breakdown(`line`, LINES),
	station: breakdown(`station`, STATIONS),
	ticket: breakdown(`ticket`, TICKETS),
}

export function resetRidership(range: Range = `30 days`): void {
	setState(rideRangeAtom, range)
	setState(rideSliceAtom, {})
	setState(rideMetricAtom, `journeys`)
	setState(rideCompareAtom, true)
	setState(rideReadingAtom, undefined)
}

/** Narrow everything to one line, station or ticket; or let it go again. */
export function narrowTo(part: Part, name: string | undefined): void {
	setState(rideSliceAtom, (slice) => {
		const next = { ...slice }
		if (name === undefined || slice[part] === name) delete next[part]
		else next[part] = name
		return next
	})
}

export function turnRange(step: number): void {
	const at = RANGES.indexOf(getState(rideRangeAtom))
	setState(
		rideRangeAtom,
		RANGES[(at + step + RANGES.length) % RANGES.length] ?? `30 days`,
	)
	setState(rideReadingAtom, undefined)
}

/** Move the reading along the chart, starting from its far end. */
export function stepReading(step: number): void {
	const count = getState(seriesSelector).now.length
	if (count === 0) return
	setState(rideReadingAtom, (at) =>
		Math.max(
			0,
			Math.min(count - 1, (at ?? count - 1) + (at === undefined ? 0 : step)),
		),
	)
}
