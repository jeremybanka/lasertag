import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { describe, test } from "node:test"

import { getState, setState, Silo } from "atom.io"
import { stateExists } from "atom.io/testing"

import { desk } from "../../src/desk/desk.ts"
import { deskList, mark, remove } from "../../src/desk/desk-list.ts"
import { followTheSky } from "../../src/follow-the-sky.ts"
import { moonStage } from "../../src/moon.ts"
import { overlakeStates } from "../../src/state/all.ts"
import { deskStates, hotbarAtoms } from "../../src/state/desk.ts"
import { skyClockAtom, skyPaletteSelector } from "../../src/state/sky.ts"

const siloNamed = (name: string): Silo =>
	new Silo({ name, lifespan: `ephemeral`, isProduction: false })

type Item = { id: string; name: string; loved: boolean }
const ITEMS: Item[] = [`a`, `b`, `c`].map((id) => ({
	id,
	name: id,
	loved: false,
}))

describe(`an application with a store of its own`, () => {
	test(`has a list of every state there is to install`, () => {
		const source = new URL(`../../src/`, import.meta.url)
		const declared = readdirSync(source, { recursive: true })
			.map(String)
			.filter((file) => /\.tsx?$/.test(file))
			.flatMap((file) =>
				[
					...readFileSync(new URL(file, source), `utf8`).matchAll(
						/^\s*key: `(overlake\w+)`/gm,
					),
				].map(([, key]) => key),
			)
		const listed = [...overlakeStates, ...deskStates].map(({ key }) => key)
		assert.deepEqual(listed.toSorted(), declared.toSorted())
	})

	test(`can put them all in its store`, () => {
		const silo = siloNamed(`everything`)
		silo.install([...overlakeStates, ...deskStates])
		silo.setState(hotbarAtoms, `mine`, [`one`])
		assert.deepEqual(silo.getState(hotbarAtoms, `mine`), [`one`])
		assert.equal(getState(hotbarAtoms, `mine`), null)
	})

	test(`has a desk whose every state is in it`, () => {
		const silo = siloNamed(`desk`)
		const rows = silo.atom<Item[]>({ key: `ownItems`, default: ITEMS })
		const list = deskList<Item>({
			rows,
			line: (row) => ({ primary: row.name, flagged: row.loved }),
			commands: [
				remove(rows),
				mark(rows, {
					id: `love`,
					label: `love`,
					keys: [`t`],
					field: `loved`,
					said: [`loved`, `not loved`],
				}),
			],
		})
		const own = desk({
			key: `own`,
			store: silo,
			places: [
				{
					name: `items`,
					columns: [
						{ views: { all: list, loved: list.only((row) => row.loved) } },
					],
				},
			],
		})
		const names = (): string =>
			silo
				.getState(rows)
				.map((row) => row.name)
				.join(``)
		const run = (id: string): void => {
			const commands = own.commands(silo.getState(own.place).set, false)
			void commands.find((command) => command.id === id)?.run()
		}
		own.reset()
		own.moveCursor(`down`)
		assert.equal(silo.getState(own.place).position, `2 of 3`)
		run(`delete`)
		assert.equal(names(), `ac`)
		// Something arrives that nobody here did: undoing the rest leaves it.
		silo.setState(rows, (all) => [...all, { ...ITEMS[0]!, id: `d`, name: `d` }])
		own.undo()
		assert.equal(names(), `abcd`)
		assert.equal(silo.getState(own.place).position, `2 of 4`)
		own.redo()
		assert.equal(names(), `acd`)
		run(`love`)
		own.turn(1)
		assert.equal(silo.getState(own.place).position, `1 of 1`)
		// atom.io's own store never heard of any of it.
		for (const token of [rows, own.looking, own.place, own.note])
			assert.equal(stateExists(token), false)
	})

	test(`has a sky that follows its own clock`, async (t) => {
		const page = globalThis as { matchMedia?: unknown }
		page.matchMedia = () => ({
			matches: false,
			addEventListener: () => {},
			removeEventListener: () => {},
		})
		t.after(() => {
			delete page.matchMedia
		})
		const silo = siloNamed(`sky`)
		silo.install(overlakeStates)
		setState(skyClockAtom, 0)
		const element = { dataset: {} as Record<string, string> }
		const stop = followTheSky({
			element: element as unknown as HTMLElement,
			store: silo,
		})
		await silo.getState(skyPaletteSelector)
		await new Promise((done) => setImmediate(done))
		stop()
		assert.equal(element.dataset[`palette`], `cloudy-night`)
		assert.equal(element.dataset[`accent`], moonStage(Date.now()))
		assert.ok(silo.getState(skyClockAtom) > 0)
		assert.equal(getState(skyClockAtom), 0)
	})
})

test(`what is pinned is kept in the browser, and read when it is wanted`, (t) => {
	const kept = new Map([
		[
			`overlake:hotbar:before`,
			JSON.stringify([`play`, ...Array(9).fill(null)]),
		],
		[`overlake:hotbar:rubbish`, `{"not":"a hotbar"}`],
	])
	const had = Object.getOwnPropertyDescriptor(globalThis, `localStorage`)
	let full = false
	Object.defineProperty(globalThis, `localStorage`, {
		configurable: true,
		value: {
			getItem: (key: string) => kept.get(key) ?? null,
			setItem: (key: string, value: string) => {
				if (full) throw new Error(`QuotaExceededError`)
				kept.set(key, value)
			},
			removeItem: (key: string) => kept.delete(key),
		},
	})
	t.after(() => {
		if (had) Object.defineProperty(globalThis, `localStorage`, had)
	})
	assert.equal(getState(hotbarAtoms, `before`)?.[0], `play`)
	assert.equal(getState(hotbarAtoms, `rubbish`), null)
	setState(hotbarAtoms, `after`, [`queue`])
	assert.equal(kept.get(`overlake:hotbar:after`), `["queue"]`)
	// A browser with no room keeps it for this visit.
	full = true
	setState(hotbarAtoms, `after`, [`love`])
	assert.deepEqual(getState(hotbarAtoms, `after`), [`love`])
	assert.equal(kept.get(`overlake:hotbar:after`), `["queue"]`)
})
