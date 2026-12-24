import type { SpaElement } from "@atom.io/spa"

import css from "./RowSketch.module.css"

/** A row as a list has it, and what is so of it. */
export type SketchedRow = {
	text: string
	tail?: string
	/** The mark of the accent before it: it is picked. */
	picked?: true
	cursor?: true
	/** Its state said by a color, and only by that. */
	dot?: `error` | `success`
	/** The words at its end are of something wrong. */
	wrong?: true
	/** The words at its end are of a pest. */
	pest?: true
	/** Keys that hang from it, over what is under it or pushing it down. */
	hint?: { text: string; pushes: boolean }
}

/** A list on the desk, as far as a plate needs one. */
export function RowSketch(props: {
	rows: readonly SketchedRow[]
	tight?: boolean
	/** The tint of the row that is wrong is over the whole list. */
	spilt?: boolean
}): SpaElement {
	const marked = () =>
		props.rows.some((row) => row.picked ?? row.dot ?? row.cursor)
	return (
		<row-sketch
			class={css.class}
			data-tight={props.tight ? `` : undefined}
			data-spilt={props.spilt ? `` : undefined}
			data-marked={marked() ? `` : undefined}
		>
			<ol>
				{props.rows.map((row) => (
					<li
						key={row.text}
						data-cursor={row.cursor && ``}
						data-picked={row.picked && ``}
						data-dot={row.dot}
						data-wrong={row.wrong && ``}
						data-pest={row.pest && ``}
					>
						<span>{row.text}</span>
						{row.tail === undefined ? null : <span>{row.tail}</span>}
						{row.hint === undefined ? null : (
							<small data-pushes={row.hint.pushes ? `` : undefined}>
								{row.hint.text}
							</small>
						)}
					</li>
				))}
			</ol>
		</row-sketch>
	)
}
