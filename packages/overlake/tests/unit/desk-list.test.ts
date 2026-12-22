import assert from "node:assert/strict"
import { describe, test } from "node:test"

import { atom, getState, setState } from "atom.io"
import { stateExists } from "atom.io/testing"

import {
	deskList,
	duplicate,
	mark,
	reapply,
	remove,
} from "../../src/desk/desk-list.ts"
import { ATOM_IO } from "../../src/desk/desk-store.ts"
import { recordList } from "../../src/desk/record-list.ts"

type Item = { id: string; name: string; loved: boolean }
const item = (id: string, name = id): Item => ({ id, name, loved: false })
const ids = (rows: readonly { id: string }[]): string =>
	rows.map((row) => row.id).join(``)
const [a, b, c, d] = [item(`a`), item(`b`), item(`c`), item(`d`)] as const

describe(`undoing a change to a list`, () => {
	test(`what was taken out goes back where it was`, () => {
		assert.equal(ids(reapply([a, b, c], [a, b, c], [a, c])), `ac`)
		assert.equal(ids(reapply([a, c], [a, c], [a, b, c])), `abc`)
		assert.equal(ids(reapply([c], [c], [a, b, c])), `abc`)
		assert.equal(ids(reapply([], [], [a, b])), `ab`)
	})
	test(`what has arrived since, or gone, or changed, is kept`, () => {
		// `d` arrived after `b` was deleted; undoing that leaves `d` where it is.
		assert.equal(ids(reapply([d, a, c], [a, c], [a, b, c])), ids([d, a, b, c]))
		// `a` has gone, so what followed it goes before the next that is left.
		assert.equal(ids(reapply([c], [a, c], [a, b, c])), `bc`)
		const renamed = item(`c`, `another name`)
		const loved = { ...a, loved: true }
		const now = reapply([loved, b, renamed], [loved, b, c], [a, b, c])
		assert.deepEqual(now, [a, b, renamed])
	})
})

describe(`a list for a desk`, () => {
	test(`shows the app's records as lines, and keeps an unchanged one's`, () => {
		const list = deskList<Item>({
			rows: atom<Item[]>({ key: `linesTest`, default: [a, b] }),
			line: (row) => ({ primary: row.name, flagged: row.loved }),
		})
		const before = list.linesOf([a, b])
		const after = list.linesOf([a, { ...b, loved: true }])
		assert.deepEqual(before[0], { id: `a`, primary: `a`, flagged: false })
		assert.equal(after[0], before[0])
		assert.notEqual(after[1], before[1])
		const some = list.only((row) => row.loved).only((row) => row.name === `b`)
		assert.equal(ids(some.linesOf([a, { ...b, loved: true }])), `b`)
	})
	test(`its commands change the app's own atom, and say what they did`, () => {
		const rows = atom<Item[]>({ key: `commandsTest`, default: [a, b, c] })
		const now = (): Item[] => [...getState(rows)] as Item[]
		const love = mark(rows, {
			id: `love`,
			label: `love`,
			field: `loved`,
			said: [`loved`, `not loved`],
		})
		assert.equal(love.act(now().slice(0, 2), ATOM_IO), `loved`)
		// On for some and not for all of them, it is turned on for the rest.
		assert.equal(love.act(now(), ATOM_IO), `loved`)
		assert.equal(love.act(now(), ATOM_IO), `not loved`)
		assert.equal(duplicate(rows).act([b], ATOM_IO), `duplicated`)
		assert.equal(new Set(now().map((row) => row.id)).size, 4)
		assert.equal(remove(rows).act([a, c], ATOM_IO), `deleted`)
		assert.deepEqual(
			now().map((row) => row.name),
			[`b`, `b`],
		)
	})
})

test(`each record knows for itself whether it has the cursor, is open or is picked`, () => {
	const list = recordList<Item>({
		key: `rowTest`,
		shown: atom<Item[]>({ key: `rowTestShown`, default: [a, b, c] }),
	})
	const has = (flag: typeof list.isCursor): string =>
		ids([a, b, c].filter(({ id }) => getState(flag.atoms, id)))
	list.reset()
	assert.equal(has(list.isCursor), `a`)
	list.step(1)
	assert.equal(has(list.isCursor), `b`)
	list.open(`b`)
	list.step(1)
	assert.equal(has(list.isCursor), `c`)
	assert.equal(has(list.isOpen), `c`)
	list.pick(`a`)
	list.pick(`c`)
	assert.equal(has(list.isPicked), `ac`)
	setState(list.picked, [`b`])
	assert.equal(has(list.isPicked), `b`)
	list.letGo()
	list.open(undefined)
	assert.equal(has(list.isPicked) + has(list.isOpen), ``)
})

test(`a record that is not drawn leaves nothing behind as the cursor passes`, () => {
	const many = Array.from({ length: 500 }, (_, index) => item(`row-${index}`))
	const list = recordList<Item>({
		key: `notDrawnTest`,
		shown: atom<Item[]>({ key: `notDrawnTestShown`, default: many }),
	})
	list.reset()
	// As the row that is drawn does, by `useRow`.
	getState(list.isCursor.atoms, `row-3`)
	for (let step = 0; step < 100; step++) list.step(1)
	assert.equal(stateExists(list.isCursor.atoms, `row-3`), true)
	assert.equal(stateExists(list.isCursor.atoms, `row-50`), false)
	// Drawn at last, a row finds out for itself.
	assert.equal(getState(list.isCursor.atoms, `row-100`), true)
})
