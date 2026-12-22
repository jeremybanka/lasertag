import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../../../src/SigilMark.tsx"
import css from "./Named.module.css"

/**
 * Someone's name with their seal before it, the same seal in every list, so
 * a person can be found down a column without reading.
 */
export function Named(props: { name: string }): SpaElement {
	return (
		<named-one class={css.class}>
			<named-seal>
				<SigilMark name={props.name} look="ink" width="100%" strength={0.65} />
			</named-seal>
			<span>{props.name}</span>
		</named-one>
	)
}
