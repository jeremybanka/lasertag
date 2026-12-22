/* cspell:ignore contenteditable */
/**
 * Keys, read the same way everywhere, and Metro's choices about which keys
 * mean what on each surface.
 *
 * Everything here is a pure function of a key event's fields, so it can be
 * tested without a browser.
 */
import type { Surface } from "./surface.ts"

/** The fields of a `KeyboardEvent` these functions read. */
export type KeyPress = Pick<
	KeyboardEvent,
	| `altKey`
	| `ctrlKey`
	| `isComposing`
	| `key`
	| `keyCode`
	| `metaKey`
	| `shiftKey`
>

export type Direction = `down` | `left` | `right` | `up`

/** What a question's answer does to the thing it asks about. */
export type Answer = `cancel` | `confirm`

const MODIFIERS = new Set([
	`Alt`,
	`AltGraph`,
	`CapsLock`,
	`Control`,
	`Fn`,
	`Meta`,
	`OS`,
	`Shift`,
])

/** Whether the key only modifies another, and says nothing by itself. */
export function isModifier(key: string): boolean {
	return MODIFIERS.has(key)
}

/**
 * Whether the press belongs to an input method that is still composing text.
 * Safari reports the Escape that ends a composition with key code 229, after
 * `isComposing` has gone false.
 */
export function isComposing(event: KeyPress): boolean {
	return event.isComposing || event.keyCode === 229
}

/**
 * The key, read once: a printable key in lower case, a named key as the
 * browser names it (`Enter`, `ArrowUp`). `undefined` while Ctrl, Alt or
 * Meta is held, since those chords belong to the browser and the system, and
 * while an input method is composing.
 */
export function keyOf(event: KeyPress): string | undefined {
	if (event.ctrlKey || event.metaKey || event.altKey) return undefined
	if (isComposing(event)) return undefined
	return event.key.length === 1 ? event.key.toLowerCase() : event.key
}

/**
 * Look the press up in a table keyed by `keyOf`, trying `shift <key>` first
 * when Shift is held: `{ z: undo, "shift z": redo }`.
 */
export function lookup<T>(
	event: KeyPress,
	table: Readonly<Record<string, T>>,
): T | undefined {
	const key = keyOf(event)
	if (key === undefined) return undefined
	if (event.shiftKey && Object.hasOwn(table, `shift ${key}`)) {
		return table[`shift ${key}`]
	}
	return Object.hasOwn(table, key) ? table[key] : undefined
}

const ARROWS: Readonly<Record<string, Direction>> = {
	ArrowUp: `up`,
	ArrowLeft: `left`,
	ArrowDown: `down`,
	ArrowRight: `right`,
}

/** The phone has no keys of its own. A keyboard's arrows are all it reads. */
export const PHONE_DIRECTIONS: Readonly<Record<string, Direction>> = ARROWS

/** WASD under the left hand, HJKL under the right, and the arrows. */
export const DESK_DIRECTIONS: Readonly<Record<string, Direction>> = {
	w: `up`,
	a: `left`,
	s: `down`,
	d: `right`,
	k: `up`,
	h: `left`,
	j: `down`,
	l: `right`,
	...ARROWS,
}

/** Which way the key moves a cursor, on this surface. */
export function direction(
	key: string,
	surface: Surface,
): Direction | undefined {
	const table = surface === `desk` ? DESK_DIRECTIONS : PHONE_DIRECTIONS
	return Object.hasOwn(table, key) ? table[key] : undefined
}

/**
 * A press to the left or the right, as a step back or on, for whatever has
 * only those two ways to go: a choice, a switch, a slider, a fold. A chord is
 * neither: Control and A selects what is typed, and turns nothing.
 */
export function sideways(
	event: KeyPress,
	surface: Surface,
): -1 | 1 | undefined {
	const way = direction(keyOf(event) ?? ``, surface)
	return way === `left` ? -1 : way === `right` ? 1 : undefined
}

/** A page back or a page on: a pivot, a month, a group of a list. */
export const PHONE_TURNS: Readonly<Record<string, -1 | 1>> = {
	PageUp: -1,
	PageDown: 1,
}

/**
 * On the desk, `q` and `e` go back and on wherever there is a before and an
 * after, and so do the brackets.
 */
export const DESK_TURNS: Readonly<Record<string, -1 | 1>> = {
	q: -1,
	"[": -1,
	PageUp: -1,
	e: 1,
	"]": 1,
	PageDown: 1,
}

export function turn(key: string, surface: Surface): -1 | 1 | undefined {
	const table = surface === `desk` ? DESK_TURNS : PHONE_TURNS
	return Object.hasOwn(table, key) ? table[key] : undefined
}

/**
 * The two keys that answer every question on the desk: `c` cancels and `v`
 * confirms. They lie side by side under the left hand, below the `q` and `e`
 * that go back and on, and never change from one question to the next.
 */
export const DESK_ANSWERS: Readonly<Record<string, Answer>> = {
	c: `cancel`,
	v: `confirm`,
}

/**
 * Controls that Enter works by itself, so Enter there is not an answer. A
 * check box is not one: Enter in a form submits it, ticked or not.
 */
const SELF_ACTING = [
	`a[href]`,
	`button`,
	`input:is([type="button"], [type="reset"], [type="submit"])`,
	`select`,
	`textarea`,
	`[contenteditable]:not([contenteditable="false"])`,
	`[role="button"]`,
	`[role="link"]`,
].join(`, `)

type Matchable = { matches?: (selector: string) => boolean }

function actsItself(target: unknown): boolean {
	const element = target as Matchable | null
	return typeof element?.matches === `function` && element.matches(SELF_ACTING)
}

/**
 * The answer a key gives to the question it is pressed in, or `undefined`.
 *
 * - Everywhere, Escape cancels, and Enter confirms unless it is pressed on
 *   something that Enter works by itself, such as a button: Enter on a
 *   question's cancel button cancels.
 * - On the desk, `c` cancels and `v` confirms as well.
 *
 * `target` is the event's target.
 */
export function answer(
	event: KeyPress,
	surface: Surface,
	target: unknown,
): Answer | undefined {
	const key = keyOf(event)
	if (key === undefined) return undefined
	if (key === `Escape`) return `cancel`
	if (key === `Enter`) return actsItself(target) ? undefined : `confirm`
	if (
		surface === `desk` &&
		!event.shiftKey &&
		Object.hasOwn(DESK_ANSWERS, key)
	) {
		return DESK_ANSWERS[key]
	}
	return undefined
}

/** Home and End go to the first and the last, on both surfaces. */
export function edge(key: string): `first` | `last` | undefined {
	if (key === `Home`) return `first`
	if (key === `End`) return `last`
	return undefined
}

const NOT_TYPED = new Set([
	`button`,
	`checkbox`,
	`color`,
	`file`,
	`hidden`,
	`image`,
	`radio`,
	`range`,
	`reset`,
	`submit`,
])

/**
 * Whether keys pressed at `target` are being typed into it. On the desk a
 * letter is a command, unless it is being typed: then it is a letter.
 */
export function isTyping(target: unknown): boolean {
	const element = target as {
		isContentEditable?: boolean
		tagName?: string
		type?: string
	} | null
	if (element === null || typeof element !== `object`) return false
	if (element.isContentEditable === true) return true
	if (element.tagName === `TEXTAREA`) return true
	if (element.tagName === `INPUT`) return !NOT_TYPED.has(element.type ?? `text`)
	return false
}
