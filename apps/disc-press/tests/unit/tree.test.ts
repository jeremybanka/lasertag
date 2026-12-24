import assert from "node:assert/strict"
import { test } from "node:test"

import type { Item } from "../../src/model/disc.ts"
import { isGroup } from "../../src/model/disc.ts"
import {
	boxOf,
	canGroup,
	copyItem,
	findItem,
	fitItem,
	followChapters,
	groupItems,
	leavesOf,
	pathTo,
	removeItems,
	reshapeItems,
	stackItems,
	takenAt,
	ungroupItems,
} from "../../src/model/tree.ts"
import { box, sampleDisc } from "./sample.ts"

const [main, scenes] = sampleDisc().menus.map(({ items }) => items) as [
	Item[],
	Item[],
]
const names = (items: readonly Item[]): string[] => items.map(({ id }) => id)

test(`a press takes the whole group, and what is in it from inside`, () => {
	assert.deepEqual(takenAt(scenes, `still`, undefined), {
		id: `noon`,
		scope: undefined,
	})
	assert.deepEqual(takenAt(scenes, `still`, `noon`), {
		id: `still`,
		scope: `noon`,
	})
	// Outside the group that it is in, it leaves the group.
	assert.deepEqual(takenAt(scenes, `night`, `noon`), {
		id: `night`,
		scope: undefined,
	})
	assert.deepEqual(pathTo(scenes, `still`), [`noon`])
})

test(`grouping stands where the front one stood, and keeps the order`, () => {
	const grouped = groupItems(main, [`more`, `title`], `g`)
	assert.deepEqual(names(grouped), [`play`, `g`])
	const group = findItem(grouped, `g`)
	assert.ok(group && isGroup(group))
	assert.deepEqual(names(group.items), [`title`, `more`])
})

test(`a group takes the one goal in it, and gives it back`, () => {
	const grouped = groupItems(main, [`title`, `play`], `g`)
	const goal = { track: `day`, chapter: 0 }
	assert.deepEqual(findItem(grouped, `g`)?.goal, goal)
	assert.equal(findItem(grouped, `play`)?.goal, undefined)
	const freed = ungroupItems(grouped, [`g`])
	assert.deepEqual(names(freed), [`title`, `play`, `more`])
	assert.equal(
		freed.filter((item) => JSON.stringify(item.goal) === JSON.stringify(goal))
			.length,
		1,
	)
	// Two goals cannot both be a group's.
	assert.equal(
		findItem(groupItems(main, [`play`, `more`], `g`), `g`)?.goal,
		undefined,
	)
})

test(`only things side by side can be grouped, and more than one`, () => {
	assert.equal(canGroup(main, [`title`]), false)
	assert.equal(canGroup(main, [`title`, `play`]), true)
	assert.equal(canGroup(scenes, [`still`, `night`]), false)
})

test(`a group with nothing left in it goes too`, () => {
	assert.deepEqual(names(removeItems(scenes, [`still`, `caption`])), [
		`night`,
		`back`,
	])
})

test(`a copy has ids of its own all the way in`, () => {
	let next = 0
	const copy = copyItem(scenes[0]!, () => `new${next++}`)
	assert.equal(leavesOf([copy]).length, 2)
	assert.ok([copy, ...leavesOf([copy])].every(({ id }) => id.startsWith(`new`)))
	assert.deepEqual(copy.goal, scenes[0]!.goal)
})

test(`things go forward and back by one, and stop at the ends`, () => {
	assert.deepEqual(names(stackItems(main, [`title`], 1)), [
		`play`,
		`title`,
		`more`,
	])
	assert.deepEqual(names(stackItems(main, [`more`], 1)), names(main))
	assert.deepEqual(names(stackItems(main, [`more`], -1)), [
		`title`,
		`more`,
		`play`,
	])
})

test(`a group is sized with all that is in it, type and all`, () => {
	const [group] = scenes as [Item]
	const from = boxOf(group)
	const big = fitItem(group, from, {
		...from,
		width: from.width * 1.5,
		height: from.height * 1.5,
	})
	const [still, caption] = leavesOf([big])
	assert.deepEqual(still?.box, box(100, 100, 480, 270))
	assert.ok(caption?.kind === `words` && caption.size === 60)
	// Moved and not sized, nothing in it is rounded.
	const moved = fitItem(group, from, { ...from, x: from.x + 7 })
	assert.deepEqual(leavesOf([moved])[0]?.box, box(107, 100, 320, 180))
})

test(`menus made square keep what is on them on them`, () => {
	const backdrop = {
		...leavesOf(scenes)[0]!,
		id: `behind`,
		box: box(0, 0, 1280, 720),
	}
	const right = { ...main[1]!, box: box(1000, 300, 280, 60) } as Item
	const [whole, moved] = reshapeItems([backdrop, right], 1280, 960)
	assert.deepEqual(boxOf(whole!), box(0, 0, 960, 720))
	assert.equal(boxOf(moved!).width, 280)
	assert.ok(boxOf(moved!).x + 280 <= 960)
})

test(`a button goes on leading to its chapter when others come and go`, () => {
	const [day] = sampleDisc().tracks
	const goal = (items: readonly Item[]) => items[0]!.goal
	const [dawn, noon] = day!.chapters
	const added = {
		...day!,
		chapters: [dawn!, { id: `new`, name: `ten`, at: 10 }, noon!],
	}
	assert.deepEqual(goal(followChapters(scenes, day!, added)), {
		track: `day`,
		chapter: 2,
	})
	const joined = { ...day!, chapters: [dawn!] }
	assert.deepEqual(goal(followChapters(scenes, day!, joined)), {
		track: `day`,
		chapter: 0,
	})
})
