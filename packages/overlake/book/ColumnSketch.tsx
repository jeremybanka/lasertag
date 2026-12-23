import type { Children, SpaElement } from "@atom.io/spa"

import css from "./ColumnSketch.module.css"

/** A window seen from further off: its columns, and what is in each. */
export function ColumnSketch(props: {
	columns: readonly {
		title: string
		lines: readonly string[]
		/** How much of the window it takes, in hundredths. */
		share: number
		/** Its lines are set for a wider column, and are cut. */
		cut?: true
	}[]
}): SpaElement {
	return (
		<column-sketch class={css.class}>
			{props.columns.map(({ title, lines, share, cut }) => (
				<section
					key={title}
					data-cut={cut && ``}
					style={{ "flex-basis": `${share}%` }}
				>
					<strong>{title}</strong>
					{lines.map((line, index) => (
						<span key={index}>{line}</span>
					))}
				</section>
			))}
		</column-sketch>
	)
}
