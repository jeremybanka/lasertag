import type { Children, SpaElement } from "@atom.io/spa"

import css from "./BookParts.module.css"

/** Something an element is made of: its drawing, its name, and a few words. */
export type Part = { name: string; says: string; draw: () => Children }

/** What an element is made of, four drawings side by side where they fit. */
export function BookParts(props: { parts: readonly Part[] }): SpaElement {
	return (
		<book-parts class={css.class}>
			<ul>
				{props.parts.map(({ name, says, draw }) => (
					<li key={name}>
						<part-drawing>{draw()}</part-drawing>
						<strong>{name}</strong>
						<p>{says}</p>
					</li>
				))}
			</ul>
		</book-parts>
	)
}
