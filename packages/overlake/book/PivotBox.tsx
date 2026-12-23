import type { SpaElement } from "@atom.io/spa"

import { PivotView } from "../src/PivotView.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import css from "./PivotBox.module.css"

/** A pivot, in as much room as a plate has. */
export function PivotBox(props: {
	title: string
	items: string[]
}): SpaElement {
	return (
		<pivot-box class={css.class}>
			<PivotView
				title={props.title}
				items={props.items.map((header) => ({
					header,
					view: () => <TextBlock variant="subtle">{header}, today</TextBlock>,
				}))}
			/>
		</pivot-box>
	)
}
