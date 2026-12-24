/** What the keys do on the canvas. */
import { getState, setState } from "atom.io"

import type { Alignment } from "../model/boxes.ts"
import { alignBoxes, around, gridStep, moveBox } from "../model/boxes.ts"
import type { Way } from "../model/buttons.ts"
import { WAYS } from "../model/buttons.ts"
import type { Disc, Item } from "../model/disc.ts"
import { MENU_HEIGHT, menuWidth } from "../model/disc.ts"
import { boxOf, changeItems, fitItem, pathTo } from "../model/tree.ts"
import {
	discSelector,
	editItems,
	gridAtom,
	heldAtom,
	heldItemsSelector,
	hold,
	menuInHandSelector,
	reachSelector,
	scopeAtom,
	stepOut,
} from "./disc-state.ts"

const held = (): Item[] => getState(heldItemsSelector) as Item[]
const room = (): { width: number; height: number } => ({
	width: menuWidth(
		(getState(discSelector) as Disc | undefined) ?? { shape: `wide` },
	),
	height: MENU_HEIGHT,
})
/** How far a key moves a thing where there is no grid. */
const NUDGE = 4

/**
 * Move what is in hand: to the next line of the grid, or a little where there
 * is no grid. With nothing in hand, the first press takes hold of something.
 */
export function nudge(way: Way): void {
	const was = held()
	if (was.length === 0) {
		turnTo(1)
		return
	}
	const from = around(was.map(boxOf))
	const { on, step } = getState(gridAtom)
	const [x, y] = WAYS[way]
	const by = (value: number, sign: number): number =>
		sign === 0 ? 0 : on ? gridStep(value, sign, step) - value : sign * NUDGE
	const { box } = moveBox(from, by(from.x, x), by(from.y, y), room(), undefined)
	const ids = was.map(({ id }) => id)
	editItems(
		`moved ${was.length === 1 ? was[0]!.name : `${was.length} things`}`,
		`nudge/${ids.join()}`,
		(items) => changeItems(items, ids, (item) => fitItem(item, from, box)),
	)
}

/** Take hold of the next thing in reach, or of the one before. */
export function turnTo(by: -1 | 1): void {
	const reach = getState(reachSelector) as readonly Item[]
	if (reach.length === 0) return
	const ids = getState(heldAtom)
	const at = reach.findIndex(({ id }) => id === ids[0])
	const next = at === -1 ? (by === 1 ? 0 : reach.length - 1) : at + by
	hold([reach[(next + reach.length) % reach.length]!.id])
}

export function pickAll(): void {
	hold((getState(reachSelector) as readonly Item[]).map(({ id }) => id))
}

/** Set things level: with each other, or one alone with the whole menu. */
export function align(how: Alignment): void {
	const was = held()
	if (was.length === 0) return
	const boxes = alignBoxes(was.map(boxOf), how, room())
	const to = new Map(was.map((item, at) => [item.id, boxes[at]!]))
	editItems(
		`aligned ${was.length === 1 ? was[0]!.name : `${was.length} things`}`,
		undefined,
		(items) =>
			changeItems(
				items,
				was.map(({ id }) => id),
				(item) => fitItem(item, boxOf(item), to.get(item.id)!),
			),
	)
}

export function back(): void {
	const scope = getState(scopeAtom)
	const items = (getState(menuInHandSelector)?.items ?? []) as Item[]
	stepOut(scope === undefined ? undefined : pathTo(items, scope).at(-1))
}

export function toggleGrid(): void {
	setState(gridAtom, (now) => ({ ...now, on: !now.on }))
}
