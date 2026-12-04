import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import { flip, offset, shift } from "@floating-ui/dom"

import css from "./ActionRail.module.css"
import { deskHintAtom, ROW_COMMANDS } from "./desk-state.ts"
import { HintPlate } from "./HintPlate.tsx"

/** How tall the rail is, in CSS pixels. Less than the space between lines. */
const HEIGHT = 18

/**
 * On the row's lower edge, from where the row starts: half over this row and
 * half over the next, in the space between their two lines of type. On the
 * upper edge only when there is no room below, and slid along to stay inside
 * the window.
 */
const MIDDLEWARE = [
	offset(-HEIGHT / 2),
	flip({ fallbackPlacements: [`top-start`] }),
	shift({ padding: 6 }),
]

/**
 * What can be done to the row under the cursor, hung off the row itself: a
 * line of small type between that row and the next, so both can still be
 * read.
 *
 * The fan belongs to the pointer; this belongs to the row. It is how the
 * hints are shown when the keys are driving and there is no pointer to
 * spring them from, and where they go when the pointer is too far into a
 * corner for the fan. Floating UI keeps it against the row, which needs
 * `floatingCapability` on the root.
 */
export function ActionRail(): SpaElement {
	const getHint = useGetter(deskHintAtom)
	const anchor = (): HTMLElement | null =>
		getHint().surface === `rail`
			? document.getElementById(getHint().anchor)
			: null
	return (
		<action-rail
			class={css.class}
			role="menu"
			aria-label="Do to this row"
			data-open={getHint().surface === `rail` ? `` : undefined}
			style={`--hint-height: ${HEIGHT}px; --hint-key: ${HEIGHT}px`}
			floating:reference={anchor()}
			floating:placement="bottom-start"
			floating:middleware={MIDDLEWARE}
		>
			{ROW_COMMANDS.map((command) => (
				<rail-slot key={command.key}>
					<HintPlate command={command} />
				</rail-slot>
			))}
		</action-rail>
	)
}
