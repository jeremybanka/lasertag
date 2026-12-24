import type { Children, SpaElement } from "@atom.io/spa"

import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./Swatch.module.css"

/** A small square of one material. */
export function Swatch(props: {
	of: `accent` | `page` | `panel` | `sky`
	children?: Children
}): SpaElement {
	return (
		<material-swatch class={css.class} data-of={props.of}>
			{props.of === `sky` ? <SkyWindow depth="deep" /> : null}
			{props.children}
		</material-swatch>
	)
}
