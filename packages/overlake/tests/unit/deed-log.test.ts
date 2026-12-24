import assert from "node:assert/strict"
import { beforeEach, describe, test } from "node:test"

import { Silo } from "atom.io"
import { stateExists } from "atom.io/testing"

import { deedLog } from "../../src/desk/deed-log.ts"

type Item = { id: string; count: number }
const START: Item[] = [
	{ id: `a`, count: 1 },
	{ id: `b`, count: 2 },
	{ id: `c`, count: 3 },
]

describe(`what was done to some records`, () => {
	const silo = new Silo({
		name: `deeds`,
		lifespan: `ephemeral`,
		isProduction: false,
	})
	const left = silo.atom<Item[]>({ key: `left`, default: START })
	const right = silo.atom<Item[]>({ key: `right`, default: [] })
	const log = deedLog({
		key: `test`,
		group: `test`,
		of: [left, right],
		store: silo,
	})
	const addTransaction = silo.transaction<(id: string, by: number) => void>({
		key: `add`,
		do: (tools, id, by) => {
			log.done(tools, `${id} and ${by}`, () => {
				if (by === 0) return
				tools.set(left, (items) =>
					items.map((item) =>
						item.id === id ? { ...item, count: item.count + by } : item,
					),
				)
			})
		},
	})
	const add = (id: string, by: number): void => {
		silo.runTransaction(addTransaction)(id, by)
	}
	const crossTransaction = silo.transaction<(id: string) => void>({
		key: `cross`,
		do: (tools, id) => {
			log.done(tools, `${id} across`, () => {
				const moved = tools.get(left).filter((item) => item.id === id)
				tools.set(left, (items) => items.filter((item) => item.id !== id))
				tools.set(right, (items) => [...items, ...moved])
			})
		},
	})
	const said = (items: typeof left): string =>
		silo
			.getState(items)
			.map(({ id, count }) => `${id}${count}`)
			.join(` `)
	const deeds = () => silo.getState(log.state)
	const off = (): unknown[] => log.commands(deeds()).map((each) => each.off)

	beforeEach(() => {
		silo.setState(left, START)
		silo.setState(right, [])
		log.reset()
	})

	test(`is taken back and done again, one at a time, and said each time`, () => {
		assert.deepEqual(off(), [`nothing has been done`, `nothing was undone`])
		add(`a`, 10)
		add(`b`, 10)
		assert.equal(said(left), `a11 b12 c3`)
		assert.equal(deeds().note, `b and 10`)
		assert.deepEqual(off(), [false, `nothing was undone`])
		log.undo()
		assert.equal(said(left), `a11 b2 c3`)
		assert.equal(deeds().note, `b and 10, undone`)
		log.undo()
		log.undo()
		assert.deepEqual(silo.getState(left), START)
		log.redo()
		assert.equal(said(left), `a11 b2 c3`)
		assert.equal(deeds().note, `a and 10, again`)
		// Something new is done, and what was undone is gone.
		add(`c`, 10)
		assert.deepEqual(off(), [false, `nothing was undone`])
		log.redo()
		assert.equal(said(left), `a11 b2 c13`)
	})

	test(`is one thing, in however many lists`, () => {
		silo.runTransaction(crossTransaction)(`b`)
		assert.equal(said(left) + `|` + said(right), `a1 c3|b2`)
		log.undo()
		assert.equal(said(left) + `|` + said(right), `a1 b2 c3|`)
		log.redo()
		assert.equal(said(left) + `|` + said(right), `a1 c3|b2`)
	})

	test(`is not what has arrived since, or changed by itself`, () => {
		add(`a`, 10)
		silo.setState(left, (items) => [
			{ id: `d`, count: 4 },
			...items.map((item) => (item.id === `c` ? { ...item, count: 9 } : item)),
		])
		log.undo()
		assert.equal(said(left), `d4 a1 b2 c9`)
	})

	test(`is nothing where nothing changed, and fifty things at most`, () => {
		add(`a`, 1)
		add(`a`, 0)
		assert.equal(deeds().past.length, 1)
		assert.equal(deeds().note, undefined)
		for (let n = 0; n < 60; n++) add(`a`, 1)
		assert.equal(deeds().past.length, 50)
		for (let n = 0; n < 60; n++) log.undo()
		assert.equal(said(left), `a12 b2 c3`)
	})

	test(`is in the store it was given, and no other`, () => {
		assert.equal(stateExists(log.state), false)
	})
})
