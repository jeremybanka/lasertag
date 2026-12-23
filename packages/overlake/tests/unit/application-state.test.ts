import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { atom, getState, selector, setState } from "atom.io"

import {
	finder,
	findLine,
	passing,
	recordList,
	savedViews,
	spokenAgo,
	spokenCount,
	spokenDay,
} from "../../src/desk/index.ts"

type Fruit = { id: string; color: string }
const fruitsAtom = atom<Fruit[]>({ key: `fruits`, default: [] })
const colorsSelector = selector<string[]>({
	key: `colors`,
	get: ({ get }) => [`any`, ...new Set(get(fruitsAtom).map((f) => f.color))],
})
const fruitViews = savedViews({
	key: `fruit`,
	views: { all: {}, red: { color: `red` } },
	facets: { color: colorsSelector },
})
const fruitFind = findLine({
	key: `fruit`,
	title: `find fruit`,
	placeholder: `a name`,
	group: `list`,
})
const shownFruitsSelector = selector<Fruit[]>({
	key: `shownFruits`,
	get: ({ get }) => {
		const found = finder(get(fruitFind.text))
		const passes = passing<Fruit>(get(fruitViews.filters), {
			color: (fruit, color) => fruit.color === color,
		})
		return get(fruitsAtom).filter((fruit) => passes(fruit) && found(fruit.id))
	},
})
const fruitList = recordList<Fruit>({
	key: `fruit`,
	one: `fruit`,
	records: fruitsAtom,
	shown: shownFruitsSelector,
	narrowedBy: [fruitViews, fruitFind],
})
const inView = (): string =>
	getState(shownFruitsSelector)
		.map(({ id }) => id)
		.join()

describe(`an application's views, filters and list`, () => {
	beforeEach(() => {
		setState(fruitsAtom, [
			{ id: `lime`, color: `green` },
			{ id: `cherry`, color: `red` },
			{ id: `plum`, color: `blue` },
		])
		fruitViews.reset()
		fruitFind.reset()
		fruitList.reset()
	})
	test(`a view keeps the filters it was left with`, () => {
		fruitViews.show(`red`)
		assert.equal(inView(), `cherry`)
		fruitViews.set(`color`, `blue`)
		assert.equal(inView(), `plum`)
		fruitViews.show(`all`)
		assert.equal(inView(), `lime,cherry,plum`)
		fruitViews.show(`red`)
		assert.equal(inView(), `plum`)
	})
	test(`the first option is no filter, and the options follow the records`, () => {
		fruitViews.set(`color`, `red`)
		assert.deepEqual(getState(fruitViews.filters), { color: `red` })
		fruitViews.set(`color`, `any`)
		assert.deepEqual(getState(fruitViews.filters), {})
		setState(fruitsAtom, [{ id: `lemon`, color: `yellow` }])
		assert.deepEqual(getState(fruitViews.facets), [
			{ name: `color`, value: `any`, options: [`any`, `yellow`] },
		])
	})
	test(`narrowed, the cursor is on one in view, and what is open stays open`, () => {
		fruitList.open(`lime`)
		assert.equal(getState(fruitList.cursor).id, `lime`)
		fruitViews.show(`red`)
		assert.equal(getState(fruitList.cursor).id, `cherry`)
		assert.equal(getState(fruitList.openRecord)?.id, `lime`)
	})
	test(`filters that are shared are the same in every view`, () => {
		const views = savedViews({
			key: `spans`,
			views: { day: {}, week: {}, year: {} },
			first: `week`,
			shared: true,
			facets: { place: [`any`, `here`, `there`] },
		})
		assert.equal(getState(views.view), `week`)
		views.set(`place`, `here`)
		views.show(`day`)
		assert.deepEqual(getState(views.filters), { place: `here` })
		views.clear()
		views.show(`year`)
		assert.deepEqual(getState(views.filters), {})
	})
	test(`a filter with no test is a mistake, and says so`, () => {
		assert.throws(() => passing({ size: `big` }, {}), /filter "size"/)
	})
})

test(`days, times and counts are said as a list says them`, () => {
	const now = new Date(2026, 11, 18, 0, 30).getTime()
	const at = (...date: [number, number, number, number?]): number =>
		new Date(...date).getTime()
	assert.equal(spokenDay(at(2026, 11, 18, 23), now), `today`)
	assert.equal(spokenDay(at(2026, 11, 17, 23), now), `yesterday`)
	assert.equal(spokenDay(at(2026, 11, 19), now), `tomorrow`)
	assert.equal(spokenDay(at(2026, 11, 2), now), `2 dec`)
	assert.equal(spokenDay(at(2025, 11, 2), now), `2 dec 2025`)
	assert.equal(spokenAgo(now - 4 * 60_000, now), `4 min`)
	assert.equal(spokenAgo(now - 3 * 3_600_000, now), `3 h`)
	assert.equal(spokenAgo(now - 26 * 3_600_000, now), `yesterday`)
	assert.equal(spokenAgo(now - 72 * 3_600_000, now), `3 days`)
	assert.equal(spokenCount(1, `issue`), `1 issue`)
	assert.equal(spokenCount(0, `reply`, `replies`), `0 replies`)
})
