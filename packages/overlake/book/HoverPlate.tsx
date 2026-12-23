import type { SpaElement } from "@atom.io/spa"

import { ListRow } from "../src/ListRow.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./HoverPlate.module.css"

/** A letter and its commands, which wait for a pointer if they are `hidden`. */
export function HoverPlate(props: { hidden: boolean }): SpaElement {
	return (
		<hover-plate class={css.class} data-hidden={props.hidden ? `` : undefined}>
			<ListRow
				primary="Ana Ferreira"
				secondary="Winter timetable: the last changes"
			/>
			<hover-commands>
				<ButtonLine>
					<PushButton>answer</PushButton>
					<PushButton>throw out</PushButton>
				</ButtonLine>
			</hover-commands>
		</hover-plate>
	)
}
