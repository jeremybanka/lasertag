import type { Children, SpaElement } from "@atom.io/spa"
import type { PaletteName } from "../src/palettes.ts"

import css from "./SkyPatch.module.css"

/** A piece of a page under a sky of its own, whatever the reader’s is. */
export function SkyPatch(props: {
	palette: PaletteName
	children?: Children
}): SpaElement {
	return (
		<sky-patch class={css.class} data-palette={props.palette}>
			{props.children}
		</sky-patch>
	)
}
