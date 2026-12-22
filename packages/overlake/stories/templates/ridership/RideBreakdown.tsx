import type { SpaElement } from "@atom.io/spa"

import css from "./RideBreakdown.module.css"

/**
 * How the journeys in view divide, between the lines, the stations or the
 * tickets: a name and a figure a row, over a bar as long as its share of
 * the largest, so the list reads as a chart as well.
 *
 * A press on a row narrows everything to it, the chart and the figures and
 * the other breakdowns; a press on the one it is narrowed to lets it go.
 */
export function RideBreakdown(props: {
	title: string
	rows: readonly { name: string; value: number }[]
	chosen: string | undefined
	total: number
	onPick: (name: string) => void
}): SpaElement {
	const most = (): number => Math.max(1, ...props.rows.map((row) => row.value))
	return (
		<ride-breakdown class={css.class}>
			<h3>{props.title}</h3>
			<ol>
				{props.rows.map((row) => (
					<li key={row.name}>
						<button
							type="button"
							data-content=""
							tabIndex={-1}
							aria-pressed={props.chosen === row.name}
							title={
								props.chosen === row.name
									? `let go of ${row.name}`
									: `only ${row.name}`
							}
							style={{ "--share": row.value / most() }}
							onMouseDown={(event) => {
								// The keys stay with the report, not the button.
								event.preventDefault()
							}}
							onClick={() => {
								props.onPick(row.name)
							}}
						>
							<span>{row.name}</span>
							<b>{Math.round(row.value).toLocaleString(`en-GB`)}</b>
							<small>
								{props.total === 0
									? ``
									: `${Math.round((row.value / props.total) * 100)}%`}
							</small>
						</button>
					</li>
				))}
			</ol>
		</ride-breakdown>
	)
}
