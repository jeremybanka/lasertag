import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import type { Middleware } from "@floating-ui/dom"
import { flip, offset, shift, size } from "@floating-ui/dom"

import css from "./ActionRail.module.css"
import {
	cursorRowId,
	deskHintAtom,
	openRail,
	ROW_COMMANDS,
} from "./desk-state.ts"
import { HintPlate } from "./HintPlate.tsx"

/** How tall a hint on the rail is, and its key, in CSS pixels. */
const HEIGHT = 18

/**
 * How much of the rail lies on its own row, in CSS pixels. Enough that its
 * words sit in the space between two lines of type and not on the line
 * beneath; no more, so the row it belongs to stays whole.
 */
const HOLD = 4

/**
 * Under the row, from where the row starts, holding on to it by a few
 * pixels. It is never wider than its row, so on a narrow one the hints go
 * to a second line. Over the row above only when there is no room below,
 * and slid along to stay inside the window.
 */
const MIDDLEWARE = [
	offset(-HOLD),
	size({
		apply({ rects, elements }) {
			elements.floating.style.maxWidth = `${rects.reference.width}px`
		},
	}),
	flip({ fallbackPlacements: [`top-start`] }),
	shift({ padding: 6 }),
	{
		// Which way it went, for the folded row it lies over to step back.
		name: `side`,
		fn: ({ placement, elements }) => {
			if (elements.reference instanceof HTMLElement) {
				elements.reference.dataset[`rail`] = placement.startsWith(`top`)
					? `over`
					: `under`
			}
			return {}
		},
	},
] satisfies Middleware[]

/**
 * What can be done to the row under the cursor, hung under the row itself:
 * a line of small type with no ground of its own.
 *
 * It is how a row's hints are shown however they were asked for: by the
 * pointer resting on the row, by a right-click, by the keys going quiet, or
 * by Tab or the menu key. Hints sprung from the pointer are for a target big
 * enough to be inside of, and a row is not one. Floating UI keeps the rail
 * against the row, which needs `floatingCapability` on the root.
 *
 * Each hint is a button, so the rail is a group of them. However the rail
 * was asked for, the pointer can go to it and press one: one the keys put
 * out stays while the pointer heads for it (`DeskWorld`). A pressed hint
 * leaves the rail out, now under the cursor row, as its key does.
 */
export function ActionRail(): SpaElement {
	const getHint = useGetter(deskHintAtom)
	const anchor = (): HTMLElement | null =>
		getHint().open ? document.getElementById(getHint().anchor) : null
	const stay = (): void => {
		const id = cursorRowId()
		if (id !== undefined && document.getElementById(id) !== null) {
			openRail(id, getHint().by)
		}
	}
	return (
		<action-rail
			class={css.class}
			role="group"
			aria-label="Do to this row"
			data-open={getHint().open ? `` : undefined}
			style={{ "--hint-height": `${HEIGHT}px`, "--hint-key": `${HEIGHT}px` }}
			floating:reference={anchor()}
			floating:placement="bottom-start"
			floating:middleware={MIDDLEWARE}
		>
			{ROW_COMMANDS.map((command) => (
				<rail-slot key={command.key}>
					<HintPlate command={command} onPressed={stay} />
				</rail-slot>
			))}
		</action-rail>
	)
}
