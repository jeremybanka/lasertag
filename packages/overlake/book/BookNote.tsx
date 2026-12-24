import type { Children, SpaElement } from "@atom.io/spa"

import css from "./BookNote.module.css"

/** A part of an element's page that is no rule: what it is, or is made of. */
export function BookNote(props: {
	title: string
	text?: string
	children?: Children
}): SpaElement {
	return (
		<book-note class={css.class}>
			<section>
				<h2>{props.title}</h2>
				{props.text === undefined ? null : <p>{props.text}</p>}
				<note-drawing>{props.children}</note-drawing>
			</section>
		</book-note>
	)
}
