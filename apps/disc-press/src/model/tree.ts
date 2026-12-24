/*
 * What is on a menu, as a tree: groups hold things, and other groups. All of
 * it is pure. Each function gives back the menu's items with one thing done
 * to them, and what it did not touch is the same object as before.
 *
 * The way in and out of a group is create-design's: a press takes the whole
 * group, a second goes into it, and while someone is in a group (`scope`) what
 * they press is one of its own.
 */
import { around, LEAST } from "./boxes.ts"
import type { Box, Group, Item, Leaf, Track } from "./disc.ts"
import { chapterAt, isGroup } from "./disc.ts"

/** The box around a thing: for a group, around all that is in it. */
export function boxOf(item: Item): Box {
	return isGroup(item) ? around(item.items.map(boxOf)) : item.box
}

/** Everything in some items that is not a group, from the back to the front. */
export function leavesOf(items: readonly Item[]): Leaf[] {
	return items.flatMap((item) =>
		isGroup(item) ? leavesOf(item.items) : [item],
	)
}

export function findItem(
	items: readonly Item[],
	id: string | undefined,
): Item | undefined {
	for (const item of items) {
		if (item.id === id) return item
		const found = isGroup(item) ? findItem(item.items, id) : undefined
		if (found !== undefined) return found
	}
	return undefined
}

/** The groups a thing is in, from the outermost. */
export function pathTo(items: readonly Item[], id: string): string[] {
	const path = (within: readonly Item[]): string[] | undefined => {
		for (const item of within) {
			if (item.id === id) return []
			const deeper = isGroup(item) ? path(item.items) : undefined
			if (deeper !== undefined) return [item.id, ...deeper]
		}
		return undefined
	}
	return path(items) ?? []
}

/** What is directly in a group, or on the menu itself. */
export function inScope(
	items: readonly Item[],
	scope: string | undefined,
): readonly Item[] {
	const group = findItem(items, scope)
	return group !== undefined && isGroup(group) ? group.items : items
}

/**
 * What a press on `id` takes hold of: the thing in the group they are in that
 * has it inside. A press on something outside that group leaves the group,
 * and takes hold on the menu itself.
 */
export function takenAt(
	items: readonly Item[],
	id: string,
	scope: string | undefined,
): { id: string; scope: string | undefined } {
	const path = [...pathTo(items, id), id]
	const at = scope === undefined ? -1 : path.indexOf(scope)
	if (scope !== undefined && at < 0) return { id: path[0]!, scope: undefined }
	return { id: path[at + 1] ?? id, scope }
}

/** Do something to the list that is directly in a group, or the menu's own. */
export function changeList(
	items: Item[],
	scope: string | undefined,
	change: (items: Item[]) => Item[],
): Item[] {
	if (scope === undefined) return change(items)
	return items.map((item) => {
		if (!isGroup(item)) return item
		if (item.id === scope) return { ...item, items: change(item.items) }
		if (findItem(item.items, scope) === undefined) return item
		return { ...item, items: changeList(item.items, scope, change) }
	})
}

export function changeItems(
	items: Item[],
	ids: readonly string[],
	change: (item: Item) => Item,
): Item[] {
	return items.map((item) => {
		if (ids.includes(item.id)) return change(item)
		if (!isGroup(item)) return item
		if (!ids.some((id) => findItem(item.items, id) !== undefined)) return item
		return { ...item, items: changeItems(item.items, ids, change) }
	})
}

/** Take things away, and every group that is left with nothing in it. */
export function removeItems(items: Item[], ids: readonly string[]): Item[] {
	return items.flatMap((item): Item[] => {
		if (ids.includes(item.id)) return []
		if (!isGroup(item)) return [item]
		const left = removeItems(item.items, ids)
		return left.length === 0 ? [] : [{ ...item, items: left }]
	})
}

/** The group that all of some things are directly in, if there is one. */
function parentOf(
	items: readonly Item[],
	ids: readonly string[],
): { scope: string | undefined } | undefined {
	const parents = new Set(ids.map((id) => pathTo(items, id).at(-1)))
	return parents.size === 1 ? { scope: [...parents][0] } : undefined
}

export function canGroup(
	items: readonly Item[],
	ids: readonly string[],
): boolean {
	return ids.length > 1 && parentOf(items, ids) !== undefined
}

/**
 * Put things in a group together, where the frontmost of them was.
 *
 * If just one of them leads somewhere, the group does from then on: a picture
 * put with the words that name it becomes one button, picture and all.
 */
export function groupItems(
	items: Item[],
	ids: readonly string[],
	id: string,
): Item[] {
	const parent = parentOf(items, ids)
	if (parent === undefined || ids.length < 2) return items
	return changeList(items, parent.scope, (list) => {
		const held = list.filter((item) => ids.includes(item.id))
		const leading = held.filter(({ goal }) => goal !== undefined)
		const goal = leading.length === 1 ? leading[0]?.goal : undefined
		const group: Group = {
			id,
			kind: `group`,
			name: leading.length === 1 ? leading[0]!.name : `group`,
			items:
				goal === undefined
					? held
					: held.map(({ goal: _, ...item }) => item as Item),
			...(goal === undefined ? {} : { goal }),
		}
		const front = list.findLastIndex((item) => ids.includes(item.id))
		return list.flatMap((item, index) =>
			index === front ? [group] : ids.includes(item.id) ? [] : [item],
		)
	})
}

/**
 * Take groups apart, each where it was. Where a group led, its words do, or
 * whatever is in front if it has none.
 */
export function ungroupItems(items: Item[], ids: readonly string[]): Item[] {
	return items.flatMap((item) => {
		if (!isGroup(item)) return [item]
		if (!ids.includes(item.id))
			return [{ ...item, items: ungroupItems(item.items, ids) }]
		const { goal } = item
		if (goal === undefined) return item.items
		const heir =
			item.items.findLast(({ kind }) => kind === `words`) ?? item.items.at(-1)
		return item.items.map((each) =>
			each === heir ? { ...each, goal: each.goal ?? goal } : each,
		)
	})
}

/** Copies of things, each with ids of its own all the way down. */
export function copyItem(item: Item, id: () => string): Item {
	return isGroup(item)
		? {
				...item,
				id: id(),
				items: item.items.map((each) => copyItem(each, id)),
			}
		: { ...item, id: id() }
}

/** Bring things one place nearer the front, or send them one back. */
export function stackItems(
	items: Item[],
	ids: readonly string[],
	way: -1 | 1,
): Item[] {
	const parent = parentOf(items, ids)
	if (parent === undefined) return items
	return changeList(items, parent.scope, (list) => {
		const to = [...list]
		const order = to.map((_, index) =>
			way === 1 ? to.length - 1 - index : index,
		)
		for (const index of order) {
			const item = to[index]!
			const next = to[index + way]
			if (!ids.includes(item.id) || next === undefined) continue
			if (ids.includes(next.id)) continue
			to[index] = next
			to[index + way] = item
		}
		return to
	})
}

/** Put a thing where its box should be, with all that is in it. */
export function fitItem(item: Item, from: Box, to: Box): Item {
	const across = from.width === 0 ? 1 : to.width / from.width
	const down = from.height === 0 ? 1 : to.height / from.height
	const same = across === 1 && down === 1
	const round = (value: number): number =>
		same ? value : Math.round(value * 100) / 100
	const fit = (each: Item): Item => {
		if (isGroup(each)) return { ...each, items: each.items.map(fit) }
		const box = {
			x: round(to.x + (each.box.x - from.x) * across),
			y: round(to.y + (each.box.y - from.y) * down),
			width: Math.max(LEAST / 4, round(each.box.width * across)),
			height: Math.max(LEAST / 4, round(each.box.height * down)),
		}
		// Type is sized with its box only when its shape is kept.
		return each.kind === `words` && Math.abs(across - down) < 1e-6
			? {
					...each,
					box,
					size: same ? each.size : Math.round(each.size * across),
				}
			: ({ ...each, box } as Item)
	}
	return fit(item)
}

/**
 * A menu's items on a menu of another width. Each keeps its size and its place
 * across, as near as it can, and what went from side to side still does.
 */
export function reshapeItems(items: Item[], was: number, now: number): Item[] {
	return items.map((item) => {
		const box = boxOf(item)
		if (box.width >= was)
			return fitItem(item, box, { ...box, x: 0, width: now })
		const share = Math.min(1, now / box.width)
		const width = Math.round(box.width * share)
		const height = Math.round(box.height * share)
		const middle = ((box.x + box.width / 2) / was) * now
		const x = Math.round(Math.min(now - width, Math.max(0, middle - width / 2)))
		return fitItem(item, box, { x, y: box.y, width, height })
	})
}

/**
 * The same things, once the chapters of a track are not what they were. A
 * button leads to a chapter by its number, so each number is brought to where
 * its chapter is now. One whose chapter is gone leads to what it was joined to.
 */
export function followChapters(
	items: readonly Item[],
	was: Track,
	now: Track,
): Item[] {
	const follow = (item: Item): Item => {
		const inside = isGroup(item) ? { items: item.items.map(follow) } : {}
		const { goal } = item
		if (goal === undefined || !(`track` in goal) || goal.track !== was.id)
			return { ...item, ...inside }
		const chapter = was.chapters[goal.chapter]
		// One that led nowhere is still to be put right by a person.
		if (chapter === undefined) return { ...item, ...inside }
		const kept = now.chapters.findIndex(({ id }) => id === chapter.id)
		const to = kept === -1 ? chapterAt(now, chapter.at) : kept
		return { ...item, ...inside, goal: { ...goal, chapter: to } }
	}
	return items.map(follow)
}
