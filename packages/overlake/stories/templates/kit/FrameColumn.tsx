import type { Children, SpaElement } from "@atom.io/spa"

import css from "./FrameColumn.module.css"

/**
 * One column of a template's frame, under a heading set like a pivot's.
 *
 * A frame shows as many whole columns as it has room for, never part of
 * one. `need` says how much room this one asks for: 1, always; 2, from the
 * room for two (41rem); 3, from the room for three (60rem). In a phone's
 * room only the `front` column shows, so a template that opens something
 * moves the front to it, and back when it is closed.
 *
 * `weight` is its share of the width beside the others.
 */
export function FrameColumn(props: {
	label: string
	heading?: Children
	need?: 1 | 2 | 3
	front?: boolean
	weight?: number
	children?: Children
}): SpaElement {
	return (
		<frame-column
			class={css.class}
			role="region"
			aria-label={props.label}
			data-need={props.need ?? 1}
			data-front={props.front ? `` : undefined}
			style={{ "flex-grow": props.weight ?? 1 }}
		>
			{props.heading === undefined ? null : <header>{props.heading}</header>}
			<column-body>{props.children}</column-body>
		</frame-column>
	)
}
