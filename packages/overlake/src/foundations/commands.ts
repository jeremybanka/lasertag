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
import { keyOf } from "./keys.ts"

/** One thing an application can do. */
export type Command<Icon extends string = string> = {
	/**
	 * What the command is, for as long as it does the same thing. The hotbar
	 * remembers commands by it, so it is never a word that is shown.
	 */
	id: string
	/** What it does, in lowercase words: `mark done`, `turn to the next view`. */
	name: string
	/** The word for it where there is room for only one, as on the hotbar. */
	brief?: string | undefined
	/** What it is about, for the palette: `letter`, `box`, `view`. */
	group?: string | undefined
	/**
	 * Its keys, as `lookup` reads them: `e`, `shift z`, `ArrowDown`. The first
	 * is the one that is shown; the rest are as good, and only quieter.
	 */
	keys?: readonly string[] | undefined
	/** Its icon, where it is a button on a phone's bar. */
	icon?: Icon | undefined
	/** More words to find it by in the palette. */
	words?: readonly string[] | undefined
	/**
	 * Why it cannot be done now. While there is a reason it is still offered,
	 * with the reason, and its key is still taken; but it does nothing.
	 */
	off?: string | undefined
	/** For a command that turns something on and off: whether it is on. */
	on?: boolean | undefined
	run: () => void
}

/**
 * The command whose key this is: the first to claim it that can be done now,
 * or else the first to claim it at all, which takes the key and does nothing.
 * So a list can put an application's own commands before the ones the frame
 * around it offers, and take whichever of the frame's keys it needs; and two
 * commands can share a key that only one of them can use at a time, as
 * Escape closes what is open, or else lets go of what is selected.
 */
export function commandFor<C extends Command>(
	event: KeyPress,
	commands: readonly C[],
): C | undefined {
	const key = keyOf(event)
	if (key === undefined) return undefined
	const wanted = event.shiftKey ? [`shift ${key}`, key] : [key]
	for (const each of wanted) {
		const claiming = commands.filter((command) => command.keys?.includes(each))
		const found =
			claiming.find((command) => command.off === undefined) ?? claiming[0]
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
		const mine = (command.keys ?? []).filter((key) => !taken.has(key))
		if (command.off === undefined) for (const key of mine) taken.add(key)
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
 * The commands a query finds, best first, by name, group and words, each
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
		const said = [command.name, command.group ?? ``, ...(command.words ?? [])]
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

export type Hotbar = readonly (string | null)[]

export const EMPTY_HOTBAR: Hotbar = HOTBAR_KEYS.map(() => null)

/** Which slot a key press is for, if it is a figure and nothing is held. */
export function slotFor(event: KeyPress): number | undefined {
	if (event.shiftKey) return undefined
	const key = keyOf(event)
	if (key === undefined) return undefined
	const index = (HOTBAR_KEYS as readonly string[]).indexOf(key)
	return index === -1 ? undefined : index
}

/**
 * Pin a command to a slot. A command is only ever in one slot, so it leaves
 * the one it was in; what was in the slot it goes to takes that one's place.
 */
export function pin(hotbar: Hotbar, index: number, id: string): Hotbar {
	if (index < 0 || index >= HOTBAR_KEYS.length) return hotbar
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

/** A hotbar as it was kept, if what was kept is one; otherwise nothing. */
export function readHotbar(kept: string | null): Hotbar | undefined {
	if (kept === null) return undefined
	try {
		const value: unknown = JSON.parse(kept)
		if (!Array.isArray(value) || value.length !== HOTBAR_KEYS.length)
			return undefined
		if (
			value.some(
				(slot) => slot !== null && (typeof slot !== `string` || slot === ``),
			)
		) {
			return undefined
		}
		return value as Hotbar
	} catch {
		return undefined
	}
}

/** A hotbar's slots, from the ids it is given first: the defaults. */
export function hotbarOf(ids: readonly string[]): Hotbar {
	return HOTBAR_KEYS.map((_, index) => ids[index] ?? null)
}

/**
 * Whether the press opens the palette: the backtick, as on the desk, or the
 * chord other applications use for theirs, Command or Control, Shift and P.
 */
export function opensPalette(event: KeyPress, macLike: boolean): boolean {
	if (event.altKey) return false
	if (event.key === `\`` && !event.ctrlKey && !event.metaKey) return true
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
