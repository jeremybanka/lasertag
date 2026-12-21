import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import type { Level } from "./signal-data.ts"
import { shownSignalsSelector } from "./signal-state.ts"
import css from "./SignalHistogram.module.css"
import { clockOf } from "./SignalRow.tsx"

/** How far back it looks, and how many columns that is cut into. */
const SPAN = 30 * 60_000
const BARS = 60

type Bar = Record<Level, number>

/**
 * How many requests there were, half a minute at a time, for the last half
 * hour of what is in view: a column of type's height per half minute, with
 * the warnings and the errors stacked on top in their own colors, so a bad
 * moment stands out before the list is read.
 *
 * It counts what the filters let through, so it is a picture of the list
 * under it, not of everything.
 */
export function SignalHistogram(): SpaElement {
	const getShown = useGetter(shownSignalsSelector)
	const bars = (): { bars: Bar[]; end: number; most: number } => {
		const shown = getShown()
		const end = shown[0]?.at ?? 0
		const all: Bar[] = Array.from({ length: BARS }, () => ({
			info: 0,
			warn: 0,
			error: 0,
		}))
		for (const signal of shown) {
			const back = end - signal.at
			if (back >= SPAN) break
			const bar = all[BARS - 1 - Math.floor((back / SPAN) * BARS)]
			if (bar !== undefined) bar[signal.level]++
		}
		let most = 1
		for (const bar of all) {
			most = Math.max(most, bar.info + bar.warn + bar.error)
		}
		return { bars: all, end, most }
	}
	const said = (): string => {
		const { bars: all } = bars()
		const errors = all.reduce((sum, bar) => sum + bar.error, 0)
		const total = all.reduce(
			(sum, bar) => sum + bar.info + bar.warn + bar.error,
			0,
		)
		return `${total} requests in the last half hour, ${errors} failed`
	}
	return (
		<signal-histogram class={css.class} role="img" aria-label={said()}>
			<histogram-bars>
				{bars().bars.map((bar, index) => (
					<i
						key={index}
						style={{
							"--info": bar.info / bars().most,
							"--warn": bar.warn / bars().most,
							"--error": bar.error / bars().most,
						}}
					/>
				))}
			</histogram-bars>
			<small>{clockOf(bars().end - SPAN).slice(0, 5)}</small>
			<small>{clockOf(bars().end).slice(0, 5)}</small>
		</signal-histogram>
	)
}
