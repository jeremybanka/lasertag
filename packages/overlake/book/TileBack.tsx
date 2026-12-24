import type { SpaElement } from "@atom.io/spa"

import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./TileBack.module.css"

/** The back of a live tile, held still so that it can be read. */
export function TileBack(props: {
	name: string
	notification: string
	message: string
}): SpaElement {
	return (
		<tile-reverse class={css.class}>
			<SkyWindow depth="tile" />
			<b>{props.notification}</b>
			<p>{props.message}</p>
			<strong>{props.name}</strong>
		</tile-reverse>
	)
}
