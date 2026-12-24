import type { SpaElement } from "@atom.io/spa"

import { namedSigil, sigilPattern } from "../src/sigils.ts"
import css from "./SigilCells.module.css"

const MIDDLE = 5

/** Whether a cell is one of the twenty-one that the rest are mirrors of. */
const decides = (across: number, down: number): boolean =>
	across >= MIDDLE && MIDDLE - down >= across - MIDDLE

/**
 * A sigil as separate cells, with the empty ones showing. With `deciding`,
 * the cells that are taken from the name stand out from their mirrors.
 */
export function SigilCells(props: {
	name: string
	deciding?: boolean
}): SpaElement {
	return (
		<sigil-cells class={css.class}>
			<svg viewBox="0 0 132 132" aria-hidden="true">
				{sigilPattern(namedSigil(props.name)).cells.flatMap((row, down) =>
					row.map((on, across) => (
						<rect
							key={`${across},${down}`}
							x={across * 12 + 1.5}
							y={down * 12 + 1.5}
							width={9}
							height={9}
							data-on={on ? `` : undefined}
							data-quiet={
								(props.deciding ? !decides(across, down) : !on) ? `` : undefined
							}
						/>
					)),
				)}
			</svg>
		</sigil-cells>
	)
}
