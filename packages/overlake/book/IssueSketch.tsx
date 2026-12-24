import type { SpaElement } from "@atom.io/spa"

import css from "./IssueSketch.module.css"

const ISSUES = [
	{ says: `Password reset mail never arrives`, bars: 3, urgent: true },
	{ says: `Split tickets where they are cheaper`, bars: 3 },
	{ says: `Group bookings over nine people`, bars: 2 },
	{ says: `Tidy the settings page`, bars: 1 },
]

/** A list of issues as Dispatch draws it, with the urgent one marked, or `loud`. */
export function IssueSketch(props: { loud?: boolean }): SpaElement {
	return (
		<issue-sketch class={css.class} data-loud={props.loud ? `` : undefined}>
			<ol>
				{ISSUES.map(({ says, bars, urgent }) => (
					<li key={says} data-urgent={urgent && ``}>
						<i style={{ "--bars": bars }} />
						<span>{says}</span>
					</li>
				))}
			</ol>
		</issue-sketch>
	)
}
