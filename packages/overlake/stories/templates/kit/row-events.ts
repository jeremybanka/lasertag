import { onCleanup, onCommit, useGetter } from "@atom.io/spa"
import { getState } from "atom.io"

import type { Binding, HoldOptions } from "../../../src/foundations/index.ts"
import { hold } from "../../../src/foundations/index.ts"
import type { RecordList } from "./record-list.ts"

function idOf(target: EventTarget | null): string | undefined {
	if (!(target instanceof Element)) return undefined
	return target.closest<HTMLElement>(`[data-id]`)?.dataset[`id`]
}

/**
 * What the pointer and a finger do to the rows inside an element, however
 * they are laid out. A row is whatever has a record's id as its `data-id`.
 *
 * - Moving over a row moves the cursor to it (a row that comes to lie
 *   under a still pointer does not take it).
 * - A press opens it beside the list, and a second press closes it.
 * - Where rows are picked (`picks`), Shift, Ctrl or Command with the press
 *   picks it instead, and so does a finger held on it, or the mouse's other
 *   button.
 *
 * And what the keys do there: a row they move the cursor to is brought into
 * view, by `reveal` if the list has its own way. When the cursor's row leaves
 * the list, the cursor is on the one that takes its place.
 */
export function rowEvents(
	list: RecordList,
	options: { picks?: boolean; reveal?: (row: HTMLElement) => void } = {},
): {
	attach: (element: HTMLElement | null) => void
	onPointerMove: (event: PointerEvent) => void
	onClick: (event: MouseEvent) => void
} {
	const { picks = false } = options
	const reveal =
		options.reveal ??
		((row: HTMLElement): void => {
			row.scrollIntoView({ block: `nearest` })
		})
	const getCursor = useGetter(list.cursor)
	const getShown = useGetter(list.shown)
	let held: Binding<HoldOptions> | undefined
	let within: HTMLElement | null = null
	onCleanup(() => {
		held?.dispose()
	})
	onCommit(getCursor, ({ id, by }) => {
		if (by !== `keys` || id === undefined) return
		const row = within?.querySelector<HTMLElement>(
			`[data-id="${CSS.escape(id)}"]`,
		)
		if (row !== null && row !== undefined) reveal(row)
	})
	onCommit(getShown, (_, before) => {
		if (before !== undefined) list.closeUp(before)
	})
	return {
		attach: (element) => {
			within = element
			if (element === null || held !== undefined || !picks) return
			held = hold(element, {
				surface: `phone`,
				onHold: (_, at) => {
					const id =
						at === undefined
							? getState(list.cursor).id
							: idOf(document.elementFromPoint(at.x, at.y))
					if (id !== undefined) list.pick(id)
				},
			})
		},
		onPointerMove: (event) => {
			if (event.movementX === 0 && event.movementY === 0) return
			const id = idOf(event.target)
			if (id !== undefined) list.point(id)
		},
		onClick: (event) => {
			const id = idOf(event.target)
			if (id === undefined) return
			list.point(id)
			if (picks && (event.shiftKey || event.metaKey || event.ctrlKey))
				list.pick(id)
			else list.toggle(id)
		},
	}
}
