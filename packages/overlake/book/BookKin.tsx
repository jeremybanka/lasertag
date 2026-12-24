import type { SpaElement } from "@atom.io/spa"

import css from "./BookKin.module.css"
import type { Part } from "./BookParts.tsx"

/** An element beside whatever is taken for it, and what tells them apart. */
export function BookKin(props: { kin: readonly Part[] }): SpaElement {
	return (
		<book-kin class={css.class}>
			<dl>
				{props.kin.map(({ name, says, draw }) => (
					<div key={name}>
						<kin-drawing>{draw()}</kin-drawing>
						<dt>{name}</dt>
						<dd>{says}</dd>
					</div>
				))}
			</dl>
		</book-kin>
	)
}
