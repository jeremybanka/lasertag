import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../SigilMark.tsx"
import css from "./SigilName.module.css"

/**
 * Someone's name with their sigil before it, the same one in every list, so
 * a person can be found down a column without reading. With an `alias`, the
 * sigil is drawn from that, and the name is still what is read.
 */
export function SigilName(props: {
	name: string
	alias?: string | undefined
}): SpaElement {
	return (
		<sigil-name class={css.class}>
			<name-sigil>
				<SigilMark
					name={props.alias ?? props.name}
					look="ink"
					width="100%"
					strength={0.65}
				/>
			</name-sigil>
			<span>{props.name}</span>
		</sigil-name>
	)
}
