import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { PART_NAMES, PARTS } from "./data.ts"
import css from "./RideBoard.module.css"
import { RideBreakdown } from "./RideBreakdown.tsx"
import { RideChart } from "./RideChart.tsx"
import { RideFigures } from "./RideFigures.tsx"
import {
	narrowTo,
	reportAtom,
	reportBlankSelector,
	reportLoadingSelector,
	reportStandingAtom,
	rideViews,
} from "./state.ts"

/**
 * The report: the figures, the chart under them, and the three breakdowns.
 *
 * It lays itself out from its own width, in whole columns: the breakdowns
 * side by side, three where there is room for three and two where there is
 * room for two; on a phone, everything one under another, and the report
 * scrolls.
 */
export function RideBoard(): SpaElement {
	const getReport = useGetter(reportAtom)
	const getStanding = useGetter(reportStandingAtom)
	const isLoading = useGetter(reportLoadingSelector)
	const isBlank = useGetter(reportBlankSelector)
	const getFilters = useGetter(rideViews.filters)
	return (
		<ride-board
			class={css.class}
			aria-busy={getStanding() === `asked` ? `true` : undefined}
		>
			<board-head>
				<RideFigures />
				<RideChart />
			</board-head>
			<board-parts style={{ "--parts": PART_NAMES.length }}>
				{PART_NAMES.map((part) => (
					<RideBreakdown
						key={part}
						title={PARTS[part]}
						rows={getReport().parts[part]}
						chosen={getFilters()[part]}
						total={getReport().figures.journeys.now}
						loading={isLoading()}
						blank={isBlank()}
						stopped={getStanding() === `failed`}
						onPick={(name) => {
							narrowTo(part, name)
						}}
					/>
				))}
			</board-parts>
		</ride-board>
	)
}
