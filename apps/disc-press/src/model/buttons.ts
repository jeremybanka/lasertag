/*
 * The buttons of a menu, and which of them the remote goes to. The preview and
 * the disc itself are steered by the same tables, so they cannot differ.
 */
import type { Box, Goal, Item } from "./disc.ts"
import { isGroup } from "./disc.ts"
import { boxOf } from "./tree.ts"

export type Button = { id: string; name: string; goal: Goal; box: Box }

/**
 * The buttons of a menu, in the order they stand in. Nothing inside a button
 * is another: a group that leads somewhere is one button.
 */
export function buttonsOf(items: readonly Item[]): Button[] {
	return items.flatMap((item) => {
		if (item.goal !== undefined) {
			const { id, name, goal } = item
			return [{ id, name, goal, box: boxOf(item) }]
		}
		return isGroup(item) ? buttonsOf(item.items) : []
	})
}

export type Way = `down` | `left` | `right` | `up`

export const WAYS: Readonly<Record<Way, readonly [x: number, y: number]>> = {
	up: [0, -1],
	left: [-1, 0],
	right: [1, 0],
	down: [0, 1],
}

/**
 * The button that is next in a direction: the nearest one, where being off to
 * a side counts for twice as much as being far. With none that way, the
 * remote stays where it is.
 */
export function buttonToward(
	buttons: readonly { box: Box }[],
	from: number,
	way: Way,
): number {
	const start = buttons[from]
	if (start === undefined) return from
	const [dx, dy] = WAYS[way]
	let best = from
	let least = Infinity
	for (const [index, { box }] of buttons.entries()) {
		if (index === from) continue
		const x = box.x + box.width / 2 - start.box.x - start.box.width / 2
		const y = box.y + box.height / 2 - start.box.y - start.box.height / 2
		const along = x * dx + y * dy
		const far = along + 2 * (Math.abs(x * dy) + Math.abs(y * dx))
		if (along > 8 && far < least) {
			least = far
			best = index
		}
	}
	return best
}
