import type { Children, SpaElement } from "@atom.io/spa"

import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./WrongTile.module.css"

/** A tile that breaks a rule, which `StartTile` cannot be made to do. */
export function WrongTile(props: {
	fault: `accent` | `centered` | `crowded` | `odd` | `round` | `shifted`
	name: string
	/** What is on it: a glyph, a face, a sigil. */
	mark?: Children
	lines?: readonly string[]
	count?: number
}): SpaElement {
	return (
		<wrong-tile class={css.class} data-fault={props.fault}>
			{props.fault === `accent` ? null : <SkyWindow depth="tile" />}
			{props.mark === undefined ? null : <tile-mark>{props.mark}</tile-mark>}
			{props.count === undefined ? null : <b>{props.count}</b>}
			<strong>{props.name}</strong>
			{props.lines?.map((line) => (
				<small key={line}>{line}</small>
			))}
		</wrong-tile>
	)
}
