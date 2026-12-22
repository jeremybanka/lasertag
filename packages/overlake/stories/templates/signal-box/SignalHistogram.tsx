import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { HISTOGRAM_SPAN, histogramSelector } from "./signal-state.ts"
import css from "./SignalHistogram.module.css"
import { clockOf } from "./SignalRow.tsx"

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
	const getHistogram = useGetter(histogramSelector)
	const said = (): string => {
		const all = getHistogram().bars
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
				{getHistogram().bars.map((bar, index) => (
					<i
						key={index}
						style={{
							"--info": bar.info / getHistogram().most,
							"--warn": bar.warn / getHistogram().most,
							"--error": bar.error / getHistogram().most,
						}}
					/>
				))}
			</histogram-bars>
			<small>{clockOf(getHistogram().end - HISTOGRAM_SPAN).slice(0, 5)}</small>
			<small>{clockOf(getHistogram().end).slice(0, 5)}</small>
		</signal-histogram>
	)
}
