import type { Children, SpaElement } from "@atom.io/spa"

import css from "./PaperSketch.module.css"

/** A page as it comes out of a printer. */
export function PaperSketch(props: {
	lines: readonly (readonly [line: string, journeys: string])[]
	rest?: string
}): SpaElement {
	return (
		<paper-sketch class={css.class}>
			<strong>journeys, by line</strong>
			{props.lines.map(([line, journeys]) => (
				<p key={line}>
					<span>{line}</span>
					<span>{journeys}</span>
				</p>
			))}
			{props.rest === undefined ? null : <small>{props.rest}</small>}
		</paper-sketch>
	)
}
