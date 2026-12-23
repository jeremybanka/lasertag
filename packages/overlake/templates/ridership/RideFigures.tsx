import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { LoadingText } from "overlake"
import { useFigures } from "overlake/desk"

import { METRIC_NAMES, METRICS, TITLE } from "./data.ts"
import css from "./RideFigures.module.css"
import {
	reportAtom,
	reportLoadingSelector,
	RIDE_HOTBAR,
	rideCompareSelector,
	rideMetricAtom,
} from "./state.ts"

/**
 * The figures of the range, side by side, each over its change from
 * the range before. They are also how the chart is chosen: the charted one
 * is in full ink, as the pivot item in view is, and a press or its number
 * key charts another.
 */
export function RideFigures(): SpaElement {
	const keyOf = useFigures(TITLE, RIDE_HOTBAR)
	const getReport = useGetter(reportAtom)
	const isLoading = useGetter(reportLoadingSelector)
	const figures = () =>
		METRIC_NAMES.map((metric) => ({
			metric,
			...METRICS[metric],
			values: getReport().figures[metric],
			/** The key that charts it, while that is what is pinned there. */
			key: keyOf(`chart:${metric}`),
		}))
	const getMetric = useGetter(rideMetricAtom)
	const setMetric = useSetter(rideMetricAtom)
	const getCompare = useGetter(rideCompareSelector)
	return (
		<ride-figures
			class={css.class}
			role="group"
			aria-label="What to chart"
			style={{ "--figures": METRIC_NAMES.length }}
		>
			{figures().map((figure) => (
				<button
					key={figure.metric}
					type="button"
					data-content=""
					tabIndex={-1}
					aria-pressed={getMetric() === figure.metric}
					aria-keyshortcuts={figure.key}
					onClick={() => {
						setMetric(figure.metric)
					}}
				>
					<small>
						{figure.key === undefined ? null : <kbd>{figure.key}</kbd>}
						{figure.label}
					</small>
					<b>
						<LoadingText loading={isLoading()}>
							{figure.say(figure.values.now)}
						</LoadingText>
					</b>
					<span>
						<LoadingText loading={isLoading()}>
							{getCompare()
								? figure.change(figure.values.now, figure.values.before)
								: ``}
						</LoadingText>
					</span>
				</button>
			))}
		</ride-figures>
	)
}
