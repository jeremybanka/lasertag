import assert from "node:assert/strict"
import { describe, test } from "node:test"

import type { Command } from "../../src/foundations/commands.ts"
import {
	asksToPin,
	checkCommands,
	commandFor,
	EMPTY_HOTBAR,
	findCommands,
	freeSlot,
	hotbarOf,
	keyShortcut,
	keyShown,
	keysLeft,
	opensPalette,
	pin,
	readHotbar,
	ROLE_KEYS,
	slotFor,
	runCommand,
	slotKey,
	titleOf,
	unpin,
	whyOff,
} from "../../src/foundations/commands.ts"
import type { KeyPress } from "../../src/foundations/keys.ts"
import { answer } from "../../src/foundations/keys.ts"

function press(key: string, held: Partial<KeyPress> = {}): KeyPress {
	return {
		key,
		altKey: false,
		ctrlKey: false,
		metaKey: false,
		shiftKey: false,
		isComposing: false,
		keyCode: 0,
		...held,
	}
}

const ran: string[] = []
function command(
	id: string,
	keys: string[],
	more: Partial<Command> = {},
): Command {
	return {
		id,
		label: id.replaceAll(`-`, ` `),
		keys,
		run: () => {
			ran.push(id)
		},
		...more,
	}
}

const DONE = command(`mark-done`, [`f`], { group: `letter` })
const FIND = command(`find-more`, [`f`, `/`], { group: `box` })
const NEXT_VIEW = command(`next-view`, [], { group: `view`, role: `after` })
const UNDO = command(`undo`, [], { role: `undo` })
const REDO = command(`redo`, [], { role: `redo` })
const THROW_OUT = command(`throw-out`, [`#`], {
	role: `remove`,
	words: [`delete`, `trash`],
})
const LIST = [DONE, FIND, NEXT_VIEW, UNDO, REDO, THROW_OUT]

describe(`commandFor`, () => {
	test(`the first command to claim a key has it`, () => {
		assert.equal(commandFor(press(`f`), LIST), DONE)
		assert.equal(commandFor(press(`/`), LIST), FIND)
	})
	test(`with Shift held, the shifted key first, then the key`, () => {
		assert.equal(commandFor(press(`Z`, { shiftKey: true }), LIST), REDO)
		assert.equal(commandFor(press(`#`, { shiftKey: true }), LIST), THROW_OUT)
	})
	test(`of two on one key, the one that can be done now`, () => {
		const close = command(`close`, [], {
			role: `back`,
			off: `nothing is open`,
		})
		const letGo = command(`let-go`, [], { role: `back` })
		assert.equal(commandFor(press(`Escape`), [close, letGo]), letGo)
		const both = { ...letGo, off: `nothing is selected` }
		assert.equal(commandFor(press(`Escape`), [close, both]), close)
		assert.deepEqual(keysLeft([close, letGo]).get(`let-go`), [`Escape`])
	})
	test(`undo, back and no are three things`, () => {
		assert.deepEqual([...ROLE_KEYS.undo], [`z`])
		assert.deepEqual([...ROLE_KEYS.back], [`Escape`])
		assert.deepEqual(checkCommands([command(`leave`, [`Escape`])]), [
			`leave has Escape, which is for back`,
		])
		assert.equal(answer(press(`c`), `desk`, null), `cancel`)
		assert.equal(answer(press(`Escape`), `desk`, null), `cancel`)
		assert.equal(answer(press(`z`), `desk`, null), undefined)
	})
	test(`a chord belongs to the browser`, () => {
		assert.equal(commandFor(press(`z`, { ctrlKey: true }), LIST), undefined)
	})
})

describe(`the roles`, () => {
	test(`a command with a role has the keys everyone knows it by`, () => {
		for (const key of [`e`, `]`, `PageDown`])
			assert.equal(commandFor(press(key), LIST), NEXT_VIEW)
		assert.equal(commandFor(press(`x`), LIST), THROW_OUT)
		assert.equal(commandFor(press(`z`), LIST), UNDO)
		assert.deepEqual([...ROLE_KEYS.up], [`w`, `k`, `ArrowUp`])
		assert.deepEqual([...ROLE_KEYS.before], [`q`, `[`, `PageUp`])
	})
	test(`Shift and z never undoes, even with nothing to redo`, () => {
		const shifted = press(`Z`, { shiftKey: true })
		assert.equal(commandFor(shifted, [UNDO]), undefined)
	})
	test(`a key of a role is found out in a command without it`, () => {
		assert.deepEqual(checkCommands(LIST), [])
		const stray = [command(`star`, [`s`]), command(`done`, [`f`, `e`])]
		assert.deepEqual(checkCommands(stray), [
			`star has s, which is for down`,
			`done has e, which is for after`,
		])
	})
	test(`so are a label of three words, and an id used twice`, () => {
		assert.deepEqual(
			checkCommands([DONE, DONE, command(`mark-all-read`, [])]),
			[
				`mark-done is the id of two commands`,
				`mark-all-read has more than two words for a button: mark all read`,
			],
		)
	})
})

describe(`a command`, () => {
	test(`is said in full by its title, or else its label`, () => {
		assert.equal(titleOf(DONE), `mark done`)
		assert.equal(titleOf({ ...DONE, title: `done with it` }), `done with it`)
	})
	test(`is off only for a reason, and then does nothing`, () => {
		assert.equal(whyOff({ ...DONE, off: false }), undefined)
		const off = { ...DONE, off: `it is done` }
		assert.equal(whyOff(off), `it is done`)
		ran.length = 0
		runCommand(off)
		runCommand(undefined)
		assert.deepEqual(ran, [])
		runCommand({ ...DONE, off: false })
		assert.deepEqual(ran, [`mark-done`])
	})
})

describe(`keysLeft`, () => {
	test(`a hint names only the keys a command still has`, () => {
		const left = keysLeft(LIST)
		assert.deepEqual(left.get(`mark-done`), [`f`])
		assert.deepEqual(left.get(`find-more`), [`/`])
		assert.deepEqual(left.get(`throw-out`), [`x`, `Delete`, `#`])
	})
})

describe(`keys as they are shown and said`, () => {
	test(`short in a hint`, () => {
		assert.equal(keyShown(`ArrowDown`), `↓`)
		assert.equal(keyShown(`Escape`), `esc`)
		assert.equal(keyShown(`shift z`), `shift z`)
	})
	test(`as aria-keyshortcuts writes them`, () => {
		assert.equal(keyShortcut(`shift z`), `Shift+Z`)
		assert.equal(keyShortcut(`Enter`), `Enter`)
		assert.equal(keyShortcut(`ctrl Enter`), `Control+Enter`)
	})
})

describe(`findCommands`, () => {
	test(`nothing typed finds them all, as they are`, () => {
		assert.deepEqual(findCommands(LIST, `  `), LIST)
	})
	test(`the letters that begin words count for more`, () => {
		assert.equal(findCommands(LIST, `md`)[0], DONE)
	})
	test(`by group and by the words it is found by`, () => {
		assert.deepEqual(findCommands(LIST, `trash`), [THROW_OUT])
		assert.equal(findCommands(LIST, `view`)[0], NEXT_VIEW)
	})
	test(`every word must be found`, () => {
		assert.deepEqual(findCommands(LIST, `undo trash`), [])
	})
})

describe(`the hotbar`, () => {
	test(`the figures, with nothing held or with Shift`, () => {
		const shifted = { ...press(`!`, { shiftKey: true }), code: `Digit1` }
		assert.equal(slotFor(shifted), 10)
		// A French keyboard types its figures with Shift.
		assert.equal(slotFor({ ...press(`&`), code: `Digit1` }), 0)
		assert.equal(slotFor({ ...press(`1`), code: `Numpad1` }), 0)
		assert.equal(slotKey(2), `3`)
		assert.equal(slotKey(19), `shift 0`)
		assert.equal(slotKey(20), undefined)
		assert.equal(slotKey(-1), undefined)
		assert.equal(slotFor(press(`1`)), 0)
		assert.equal(slotFor(press(`0`)), 9)
		assert.equal(slotFor(press(`!`, { shiftKey: true })), undefined)
		assert.equal(slotFor(press(`1`, { altKey: true })), undefined)
		assert.equal(slotFor(press(`q`)), undefined)
	})
	test(`a figure is what is pinned to it, before a command's own key`, () => {
		const go = command(`go`, [`1`])
		const list = [go, DONE]
		assert.equal(commandFor(press(`1`), list), go)
		assert.equal(commandFor(press(`1`), list, hotbarOf([`mark-done`])), DONE)
		// Pinned, but not something this application can do: its own key again.
		assert.equal(commandFor(press(`1`), list, hotbarOf([`gone`])), go)
	})
	test(`a command is pinned to one slot only, and trades places`, () => {
		const bar = hotbarOf([`a`, `b`])
		assert.deepEqual(pin(bar, 2, `c`).slice(0, 3), [`a`, `b`, `c`])
		assert.deepEqual(pin(bar, 0, `b`).slice(0, 2), [`b`, `a`])
		assert.deepEqual(unpin(bar, `a`).slice(0, 2), [null, `b`])
		assert.equal(freeSlot(bar), 2)
		assert.equal(pin(bar, 20, `c`), bar)
		assert.equal(pin(bar, 10, `a`).indexOf(`a`), 10)
	})
	test(`what was kept is read back only if it is a hotbar`, () => {
		assert.deepEqual(readHotbar(JSON.stringify(EMPTY_HOTBAR)), EMPTY_HOTBAR)
		const ten = hotbarOf([`a`]).slice(0, 10)
		assert.deepEqual(readHotbar(JSON.stringify(ten)), hotbarOf([`a`]))
		assert.equal(readHotbar(`[1,2]`), undefined)
		assert.equal(readHotbar(`not json`), undefined)
		assert.equal(readHotbar(null), undefined)
	})
})

describe(`the palette's keys`, () => {
	test(`the backtick or p, or the chord of other applications`, () => {
		assert.equal(opensPalette(press(`\``), false), true)
		assert.equal(
			opensPalette(press(`P`, { ctrlKey: true, shiftKey: true }), false),
			true,
		)
		assert.equal(
			opensPalette(press(`P`, { metaKey: true, shiftKey: true }), true),
			true,
		)
		assert.equal(
			opensPalette(press(`P`, { ctrlKey: true, shiftKey: true }), true),
			false,
		)
		assert.equal(opensPalette(press(`p`), false), true)
	})
	test(`Command or Control and Enter pins`, () => {
		assert.equal(asksToPin(press(`Enter`, { ctrlKey: true }), false), true)
		assert.equal(asksToPin(press(`Enter`), false), false)
		assert.equal(asksToPin(press(`Enter`, { metaKey: true }), true), true)
	})
})

test(`running a command found by its key`, () => {
	ran.length = 0
	commandFor(press(`z`), LIST)?.run()
	assert.deepEqual(ran, [`undo`])
})
