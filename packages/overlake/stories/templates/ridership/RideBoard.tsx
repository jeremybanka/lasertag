import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { RideBreakdown } from "./RideBreakdown.tsx"
import { RideChart } from "./RideChart.tsx"
import { RideFigures } from "./RideFigures.tsx"
import {
	narrowTo,
	rideBreakdownSelectors,
	rideSliceAtom,
} from "./ride-state.ts"
import css from "./RideBoard.module.css"

/**
 * The report: the figures, the chart under them, and the three breakdowns.
 *
 * It lays itself out from its own width, in whole columns: the breakdowns
 * side by side, three where there is room for three and two where there is
 * room for two; on a phone, everything one under another, and the report
 * scrolls.
 */
export function RideBoard(): SpaElement {
	const getSlice = useGetter(rideSliceAtom)
	const getLines = useGetter(rideBreakdownSelectors, `line`)
	const getStations = useGetter(rideBreakdownSelectors, `station`)
	const getTickets = useGetter(rideBreakdownSelectors, `ticket`)
	const total = (): number =>
		getLines().reduce((sum, row) => sum + row.value, 0)
	return (
		<ride-board class={css.class}>
			<board-head>
				<RideFigures />
				<RideChart />
			</board-head>
			<board-parts>
				<RideBreakdown
					title="lines"
					rows={getLines()}
					chosen={getSlice().line}
					total={total()}
					onPick={(name) => {
						narrowTo(`line`, name)
					}}
				/>
				<RideBreakdown
					title="stations"
					rows={getStations()}
					chosen={getSlice().station}
					total={total()}
					onPick={(name) => {
						narrowTo(`station`, name)
					}}
				/>
				<RideBreakdown
					title="tickets"
					rows={getTickets()}
					chosen={getSlice().ticket}
					total={total()}
					onPick={(name) => {
						narrowTo(`ticket`, name)
					}}
				/>
			</board-parts>
		</ride-board>
	)
}
