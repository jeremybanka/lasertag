import type { Children, SpaElement } from "@atom.io/spa"
import { DUSK } from "../stories/pictures.ts"

import css from "./WrongGround.module.css"

/** A page on a ground that no sky gives: white, night with blue in it, or a photograph. */
export function WrongGround(props: {
	fault: `blue` | `picture` | `white`
	children?: Children
}): SpaElement {
	return (
		<wrong-ground class={css.class} data-fault={props.fault}>
			{props.fault === `picture` ? <img src={DUSK} alt="" /> : null}
			<ground-page>{props.children}</ground-page>
		</wrong-ground>
	)
}
