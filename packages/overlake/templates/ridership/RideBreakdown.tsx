import type { SpaElement } from "@atom.io/spa"
import { LoadingText } from "overlake"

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
	/** These are only holding the place of what was asked for. */
	loading: boolean
	/** They are made up: there is nothing to press. */
	blank: boolean
	/** What was asked for is not coming. */
	stopped: boolean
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
							disabled={props.blank}
							aria-pressed={props.chosen === row.name}
							title={
								props.blank
									? undefined
									: props.chosen === row.name
										? `let go of ${row.name}`
										: `only ${row.name}`
							}
							style={{ "--share": row.value / most() }}
							onClick={() => {
								props.onPick(row.name)
							}}
						>
							<span>
								<LoadingText
									loading={props.loading}
									look={props.blank ? `bars` : `faint`}
									stopped={props.stopped}
								>
									{row.name}
								</LoadingText>
							</span>
							<b>
								<LoadingText loading={props.loading}>
									{Math.round(row.value).toLocaleString(`en-GB`)}
								</LoadingText>
							</b>
							<small>
								<LoadingText loading={props.loading}>
									{`${Math.round((row.value / (props.total || 1)) * 100)}%`}
								</LoadingText>
							</small>
						</button>
					</li>
				))}
			</ol>
		</ride-breakdown>
	)
}
