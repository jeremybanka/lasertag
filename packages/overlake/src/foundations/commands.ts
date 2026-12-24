/**
 * Commands: one list of what an application can do, from which everything
 * that does it is drawn. The keys, the hints that name them, the icons a
 * phone has in their place, the palette that finds any of them by name, and
 * the hotbar a person pins their own to are five ways to the same list, so
 * they can never say different things.
 *
 * Everything here is a pure function of the list and a key event's fields,
 * so it can be tested without a browser.
 */
import type { KeyPress } from "./keys.ts"
import { DESK_DIRECTIONS, DESK_TURNS, keyOf } from "./keys.ts"

/** What a command is, where it is one of those every application has. */
export type CommandRole =
	| `after`
	| `back`
	| `before`
	| `copy`
	| `down`
	| `left`
	| `palette`
	| `pick`
	| `redo`
	| `remove`
	| `right`
	| `undo`
	| `up`

/** The keys a table of keys has for one of its meanings. */
function keysFor<T>(table: Readonly<Record<string, T>>, meaning: T): string[] {
	return Object.keys(table).filter((key) => table[key] === meaning)
}

/**
 * The keys that mean one thing in every application, by what they mean. A
 * person's hands know them already, from here or from everywhere else, so no
 * application may give one of them another meaning.
 *
 * - WASD, HJKL and the arrows move.
 * - `q` and `e` are the bumpers, left and right: they turn the view.
 * - `z` undoes what was done, and with Shift does it again.
 * - Escape goes back a step, and changes nothing: out of what is open, or
 *   what is selected, or what is being chosen.
 * - `x` takes the thing away, as cut does. `c` makes another of it, as copy
 *   does. `v` picks it: it is what will be acted on.
 * - The backtick, or `p`, opens the palette.
 *
 * In a question `c` and `v` are its answers, no and yes: see `answer`. No
 * and back come to the same there, so Escape says no as well.
 */
export const ROLE_KEYS: Readonly<Record<CommandRole, readonly string[]>> = {
	up: keysFor(DESK_DIRECTIONS, `up`),
	left: keysFor(DESK_DIRECTIONS, `left`),
	down: keysFor(DESK_DIRECTIONS, `down`),
	right: keysFor(DESK_DIRECTIONS, `right`),
	before: keysFor(DESK_TURNS, -1),
	after: keysFor(DESK_TURNS, 1),
	undo: [`z`],
	redo: [`shift z`],
	back: [`Escape`],
	remove: [`x`, `Delete`],
	copy: [`c`],
	pick: [`v`],
	palette: [`\``, `p`],
}

const ROLES: ReadonlyMap<string, CommandRole> = new Map(
	(Object.keys(ROLE_KEYS) as CommandRole[]).flatMap((role) =>
		ROLE_KEYS[role].map((key) => [key, role] as const),
	),
)

/** One thing an application can do. */
export type Command<Icon extends string = string> = {
	/**
	 * What the command is, for as long as it does the same thing. The hotbar
	 * remembers commands by it, so it is never a word that is shown.
	 */
	id: string
	/** What every button for it says: one word or two, `throw out`. */
	label: string
	/**
	 * What it does, in full, where there is room to say it: in the palette, to
	 * a pointer that rests on its button, and to a screen reader. It is the
	 * label unless it is given.
	 */
	title?: string | undefined
	/** What it is about, for the palette: `letter`, `box`, `view`. */
	group?: string | undefined
	/**
	 * What it is, if it is one of the things every application does: it has
	 * that role's keys, before any of its own.
	 */
	role?: CommandRole | undefined
	/**
	 * Its own keys, as `lookup` reads them: `f`, `shift n`, `Enter`. The first
	 * is the one that is shown; the rest are as good, and only quieter. None
	 * may be a role's: see `checkCommands`.
	 */
	keys?: readonly string[] | undefined
	/** Its icon, where it is a button on a phone's bar. */
	icon?: Icon | undefined
	/** More words to find it by in the palette. */
	words?: readonly string[] | undefined
	/**
	 * Why it cannot be done now. While there is a reason it is still offered,
	 * with the reason, and its key is still taken; but it does nothing. So
	 * that it can be written as `empty && "nothing is here"`, `false` is no
	 * reason.
	 */
	off?: string | false | undefined
	/** For a command that turns something on and off: whether it is on. */
	on?: boolean | undefined
	run: () => void
}

/** All of a command's keys: its role's, then its own. */
export function commandKeys(command: Command): readonly string[] {
	const own = command.keys ?? []
	return command.role === undefined ? own : [...ROLE_KEYS[command.role], ...own]
}

/** What a command does, in full: its title, or else its label. */
export function titleOf(command: Command): string {
	return command.title ?? command.label
}

/** Why a command cannot be done now, or nothing if it can. */
export function whyOff(command: Command): string | undefined {
	return command.off || undefined
}

/** Do a command, if there is one and it can be done now. */
export function runCommand(command: Command | undefined): void {
	if (command !== undefined && whyOff(command) === undefined) command.run()
}

/**
 * What is wrong with a list of commands, each said in a line. There should
 * be nothing:
 *
 * - a key of a role, on a command that has not got that role;
 * - a label of more than two words, which only content can have (the style
 *   guide tells the two apart);
 * - an id that two commands have, so that a pin could be either.
 */
export function checkCommands(commands: readonly Command[]): string[] {
	const ids = new Set<string>()
	return commands.flatMap(({ id, label, keys = [] }) => {
		const wrong = keys.flatMap((key) => {
			const role = ROLES.get(key)
			return role === undefined
				? []
				: [`${id} has ${key}, which is for ${role}`]
		})
		if (label.trim().split(/\s+/).length > 2)
			wrong.push(`${id} has more than two words for a button: ${label}`)
		if (ids.has(id)) wrong.push(`${id} is the id of two commands`)
		ids.add(id)
		return wrong
	})
}

/**
 * The command whose key this is: the first to claim it that can be done now,
 * or else the first to claim it at all, which takes the key and does nothing.
 * So two commands can share a key that only one of them can use at a time, as
 * Escape closes what is open, or else lets go of what is selected.
 *
 * With Shift held it is the shifted key first, and then the key itself, so
 * that capitals do no harm; except that a role with Shift is never the role
 * without it. Shift and `z` does not undo where there is nothing to redo.
 *
 * Given a hotbar, a figure is what is pinned to it before it is anything else.
 */
export function commandFor<C extends Command>(
	event: KeyPress & { code?: string | undefined },
	commands: readonly C[],
	hotbar: Hotbar = [],
): C | undefined {
	const pinned = hotbar[slotFor(event) ?? -1] ?? undefined
	const held = commands.find((command) => command.id === pinned)
	if (held !== undefined) return held
	const key = keyOf(event)
	if (key === undefined) return undefined
	const shifted = `shift ${key}`
	const wanted = !event.shiftKey
		? [key]
		: ROLES.has(shifted)
			? [shifted]
			: [shifted, key]
	for (const each of wanted) {
		const claiming = commands.filter((command) =>
			commandKeys(command).includes(each),
		)
		const found =
			claiming.find((command) => whyOff(command) === undefined) ?? claiming[0]
		if (found !== undefined) return found
	}
	return undefined
}

/**
 * The keys each command has, once the commands before it that can be done
 * now have taken theirs: what a hint should say, so it never names a key that
 * does something else. One that cannot be done now takes no key from those
 * after it.
 */
export function keysLeft<C extends Command>(
	commands: readonly C[],
): Map<string, readonly string[]> {
	const taken = new Set<string>()
	const left = new Map<string, readonly string[]>()
	for (const command of commands) {
		const mine = commandKeys(command).filter((key) => !taken.has(key))
		if (whyOff(command) === undefined) for (const key of mine) taken.add(key)
		left.set(command.id, mine)
	}
	return left
}

/** A key as a hint shows it: short, and in the hint's lowercase. */
export function keyShown(key: string): string {
	return key
		.split(` `)
		.map((part) => KEY_SHOWN[part] ?? part)
		.join(` `)
}

const KEY_SHOWN: Readonly<Record<string, string>> = {
	ArrowUp: `↑`,
	ArrowDown: `↓`,
	ArrowLeft: `←`,
	ArrowRight: `→`,
	Enter: `↵`,
	Escape: `esc`,
	Backspace: `⌫`,
	Delete: `del`,
	PageUp: `page up`,
	PageDown: `page down`,
	" ": `space`,
}

/** A key as `aria-keyshortcuts` writes it: `shift z` is `Shift+Z`. */
export function keyShortcut(key: string): string {
	return key
		.split(` `)
		.map((part) => {
			if (part === `shift`) return `Shift`
			if (part === `ctrl`) return `Control`
			if (part === ` ` || part === `space`) return `Space`
			return part.length === 1 ? part.toUpperCase() : part
		})
		.join(`+`)
}

/**
 * How well the words of a query are found, in order, in a command's words:
 * lower is better, and `undefined` is not at all. A letter that begins a word
 * counts for more than one inside it, so `md` finds `mark done` first.
 */
function score(needle: string, haystack: string): number | undefined {
	let total = 0
	let at = -1
	for (const letter of needle) {
		const found = haystack.indexOf(letter, at + 1)
		if (found === -1) return undefined
		total += found - at - 1
		if (found === 0 || haystack[found - 1] === ` `) total -= 2
		at = found
	}
	return total
}

/**
 * The commands a query finds, best first, by title, group and words, each
 * word of the query in turn. With nothing typed, all of them, as they are.
 */
export function findCommands<C extends Command>(
	commands: readonly C[],
	query: string,
): C[] {
	const words = query.trim().toLowerCase().split(/\s+/).filter(Boolean)
	if (words.length === 0) return [...commands]
	const found: { command: C; index: number; score: number }[] = []
	commands.forEach((command, index) => {
		const said = [
			titleOf(command),
			command.group ?? ``,
			...(command.words ?? []),
		]
			.join(` `)
			.toLowerCase()
		let total = 0
		for (const word of words) {
			const each = score(word, said)
			if (each === undefined) return
			total += each
		}
		found.push({ command, index, score: total })
	})
	return found
		.sort((a, b) => a.score - b.score || a.index - b.index)
		.map(({ command }) => command)
}

/**
 * The hotbar's keys: the row of figures, in the order they lie under the
 * hand. A slot holds the id of the command pinned to it, or nothing.
 */
export const HOTBAR_KEYS = [
	`1`,
	`2`,
	`3`,
	`4`,
	`5`,
	`6`,
	`7`,
	`8`,
	`9`,
	`0`,
] as const

/** The hotbar's slots: ten for the figures, and ten more with Shift held. */
export type Hotbar = readonly (string | null)[]

export const EMPTY_HOTBAR: Hotbar = [...HOTBAR_KEYS, ...HOTBAR_KEYS].map(
	() => null,
)

/** The key of a slot, as commands' keys are written: `3`, or `shift 3`. */
export function slotKey(index: number): string | undefined {
	const figure = HOTBAR_KEYS[index % HOTBAR_KEYS.length]
	if (figure === undefined || index >= EMPTY_HOTBAR.length) return undefined
	return index < HOTBAR_KEYS.length ? figure : `shift ${figure}`
}

/**
 * Which slot a key press is for, if it is a figure, with Shift or nothing
 * held. The key is known by where it is, since with Shift it types something
 * else (`!`), and on some keyboards it types a figure only then.
 */
export function slotFor(
	event: KeyPress & { code?: string | undefined },
): number | undefined {
	const key = keyOf(event)
	if (key === undefined) return undefined
	const place = /^Digit(\d)$/.exec(event.code ?? ``)?.[1]
	const figure = place ?? (event.shiftKey ? undefined : key)
	const index = (HOTBAR_KEYS as readonly (string | undefined)[]).indexOf(figure)
	if (index === -1) return undefined
	return event.shiftKey ? index + HOTBAR_KEYS.length : index
}

/**
 * Pin a command to a slot. A command is only ever in one slot, so it leaves
 * the one it was in; what was in the slot it goes to takes that one's place.
 */
export function pin(hotbar: Hotbar, index: number, id: string): Hotbar {
	if (index < 0 || index >= hotbar.length) return hotbar
	const from = hotbar.indexOf(id)
	const displaced = hotbar[index] ?? null
	return hotbar.map((slot, at) => {
		if (at === index) return id
		if (at === from) return displaced
		return slot
	})
}

/** Take a command off the hotbar, wherever it is. */
export function unpin(hotbar: Hotbar, id: string): Hotbar {
	return hotbar.map((slot) => (slot === id ? null : slot))
}

/** The first slot with nothing in it, if there is one. */
export function freeSlot(hotbar: Hotbar): number | undefined {
	const index = hotbar.indexOf(null)
	return index === -1 ? undefined : index
}

/**
 * A hotbar as it was kept, if what was kept is one; otherwise nothing. One
 * kept before there were slots for Shift has none in them.
 */
export function readHotbar(kept: string | null): Hotbar | undefined {
	if (kept === null) return undefined
	try {
		const value: unknown = JSON.parse(kept)
		if (!Array.isArray(value)) return undefined
		if (![HOTBAR_KEYS.length, EMPTY_HOTBAR.length].includes(value.length))
			return undefined
		if (
			value.some(
				(slot) => slot !== null && (typeof slot !== `string` || slot === ``),
			)
		) {
			return undefined
		}
		return hotbarOf(value as Hotbar)
	} catch {
		return undefined
	}
}

/** A hotbar's slots, from the ids it is given first: the defaults. */
export function hotbarOf(ids: readonly (string | null)[]): Hotbar {
	return EMPTY_HOTBAR.map((_, index) => ids[index] ?? null)
}

/**
 * Whether the press opens the palette: the backtick or `p`, or the chord
 * other applications use for theirs, Command or Control, Shift and P.
 */
export function opensPalette(event: KeyPress, macLike: boolean): boolean {
	if (event.altKey) return false
	const key = keyOf(event)
	if (key !== undefined && ROLES.get(key) === `palette`) return true
	const mod = macLike
		? event.metaKey && !event.ctrlKey
		: event.ctrlKey && !event.metaKey
	return mod && event.shiftKey && event.key.toLowerCase() === `p`
}

/** Whether the press asks to pin, in the palette: Command or Control and Enter. */
export function asksToPin(event: KeyPress, macLike: boolean): boolean {
	if (event.key !== `Enter` || event.altKey || event.shiftKey) return false
	return macLike
		? event.metaKey && !event.ctrlKey
		: event.ctrlKey && !event.metaKey
}
