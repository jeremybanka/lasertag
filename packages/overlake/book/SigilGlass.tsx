import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import { SkyWindow } from "../src/SkyWindow.tsx"
import css from "./SigilGlass.module.css"

/** A window onto the sky about one letter, with its writer's sigil on the glass. */
export function SigilGlass(props: { loud?: boolean }): SpaElement {
	return (
		<sigil-glass class={css.class} data-loud={props.loud ? `` : undefined}>
			<SkyWindow depth="type" />
			<strong>
				winter timetable,
				<br />
				the last changes
			</strong>
			<span>Ana Ferreira, 09:40</span>
			<glass-sigil>
				<SigilMark
					name="Ana Ferreira"
					look="ground"
					width={props.loud ? `165px` : `44px`}
				/>
			</glass-sigil>
		</sigil-glass>
	)
}
