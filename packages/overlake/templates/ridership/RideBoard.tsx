import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { PARTS } from "./data.ts"
import css from "./RideBoard.module.css"
import { RideBreakdown } from "./RideBreakdown.tsx"
import { RideChart } from "./RideChart.tsx"
import { RideFigures } from "./RideFigures.tsx"
import { narrowTo, reportAtom, rideViews } from "./state.ts"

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
	const getFilters = useGetter(rideViews.filters)
	const total = (): number =>
		getReport().parts.line.reduce((sum, row) => sum + row.value, 0)
	return (
		<ride-board class={css.class}>
			<board-head>
				<RideFigures />
				<RideChart />
			</board-head>
			<board-parts>
				{PARTS.map((part) => (
					<RideBreakdown
						key={part}
						title={`${part}s`}
						rows={getReport().parts[part]}
						chosen={getFilters()[part]}
						total={total()}
						onPick={(name) => {
							narrowTo(part, name)
						}}
					/>
				))}
			</board-parts>
		</ride-board>
	)
}
