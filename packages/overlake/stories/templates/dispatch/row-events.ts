import { onCleanup, onCommit, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import type { Binding, HoldOptions } from "../../../src/foundations/index.ts"
import { hold } from "../../../src/foundations/index.ts"
import {
	dispatchCursorAtom,
	dispatchOpenAtom,
	toggleSelected,
} from "./dispatch-state.ts"

function idOf(target: EventTarget | Element | null): string | undefined {
	if (!(target instanceof Element)) return undefined
	return target.closest<HTMLElement>(`[data-id]`)?.dataset[`id`]
}

/**
 * What the pointer and a finger do to the rows inside an element, the same
 * in a list and on a board:
 *
 * - moving over a row moves the cursor to it (a row that comes to lie
 *   under a still pointer does not take it);
 * - a press opens it beside the list, and a second press closes it;
 * - Shift, Ctrl or Command with the press selects it instead, and so does a
 *   finger held on it, or the mouse's other button.
 *
 * And what the keys do there: a row they move the cursor to is brought into
 * view.
 */
export function rowEvents(): {
	attach: (element: HTMLElement | null) => void
	onPointerMove: (event: PointerEvent) => void
	onClick: (event: MouseEvent) => void
} {
	const getCursor = useGetter(dispatchCursorAtom)
	let held: Binding<HoldOptions> | undefined
	let within: HTMLElement | null = null
	onCleanup(() => {
		held?.dispose()
	})
	onCommit(getCursor, (cursor) => {
		if (cursor.by !== `keys` || cursor.id === undefined) return
		within
			?.querySelector(`[data-id="${cursor.id}"]`)
			?.scrollIntoView({ block: `nearest` })
	})
	return {
		attach: (element) => {
			within = element
			if (element === null || held !== undefined) return
			held = hold(element, {
				surface: `phone`,
				onHold: (cause, at) => {
					const id =
						at === undefined
							? getState(dispatchCursorAtom).id
							: idOf(document.elementFromPoint(at.x, at.y))
					if (id !== undefined) toggleSelected(id)
				},
			})
		},
		onPointerMove: (event) => {
			const id = idOf(event.target)
			if (id !== undefined && id !== getState(dispatchCursorAtom).id) {
				setState(dispatchCursorAtom, { id, by: `pointer` })
			}
		},
		onClick: (event) => {
			const id = idOf(event.target)
			if (id === undefined) return
			setState(dispatchCursorAtom, { id, by: `pointer` })
			if (event.shiftKey || event.metaKey || event.ctrlKey) {
				toggleSelected(id)
				return
			}
			setState(dispatchOpenAtom, (open) => (open === id ? undefined : id))
		},
	}
}
