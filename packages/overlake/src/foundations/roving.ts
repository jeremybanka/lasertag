/* cspell:ignore activedescendant */
/**
 * One cursor over a set of items: a list, a grid of letters, a menu, the
 * answers to a question.
 *
 * The cursor's place is the component's state, read through `active` and
 * changed through `onMove`. Items are found in document order each time, so
 * items added, removed or reordered are never out of step.
 *
 * Either the cursor is where the keys are (`focus`: one item is the group's
 * Tab stop and the arrows move focus, as in tabs, menus and the jump grid),
 * or the keys stay in a text field and the cursor is announced with
 * `aria-activedescendant` (`active-descendant`, as in a combobox, whose
 * items may live outside the field).
 *
 * - On the phone the arrows move it, Home and End go to the ends, and a
 *   keyboard's letters go to the item whose name they begin.
 * - On the desk WASD, HJKL and the arrows move it, unless a letter is being
 *   typed; and the pointer moves the same cursor as it passes over an item,
 *   because the pointer and the keys move one cursor.
 */
import type { Direction } from "./keys.ts"
import { direction, edge, isTyping, keyOf } from "./keys.ts"
import type { Binding, Surface } from "./surface.ts"
import type { Typeahead } from "./typeahead.ts"
import { TYPEAHEAD_START, typeahead } from "./typeahead.ts"

export type RovingCause = `keys` | `pointer`

export type RovingOptions = {
	surface: Surface
	/** The items, in document order. */
	items: () => readonly HTMLElement[]
	/** Where the cursor is, as an index into `items`, or -1. */
	active: () => number
	/** Move the cursor: write it to state. */
	onMove: (index: number, item: HTMLElement, cause: RovingCause) => void
	/**
	 * Which arrows move it. `vertical` and `horizontal` hear one pair, `both`
	 * hears all four as back and on, and `grid` steps rows of `columns`.
	 */
	orientation?: `both` | `grid` | `horizontal` | `vertical`
	columns?: number
	/** Whether moving past an end comes round to the other. */
	loop?: boolean
	mode?: `active-descendant` | `focus`
	/** Items the cursor passes over. By default, disabled ones. */
	skip?: (item: HTMLElement) => boolean
	/** The name an item is found by when typed, on the phone. */
	label?: (item: HTMLElement) => string | undefined
	/** On the desk, whether the pointer moves the cursor. True by default. */
	followPointer?: boolean
	/** False while the cursor is put away, as when a combobox's list is shut. */
	enabled?: () => boolean
}

function disabled(item: HTMLElement): boolean {
	return item.matches(`:disabled, [aria-disabled="true"]`)
}

function stepOf(
	way: Direction,
	orientation: NonNullable<RovingOptions[`orientation`]>,
	columns: number,
	rtl: boolean,
): number {
	const back = way === `up` || way === (rtl ? `right` : `left`)
	const sideways = way === `left` || way === `right`
	switch (orientation) {
		case `vertical`:
			return sideways ? 0 : back ? -1 : 1
		case `horizontal`:
			return sideways ? (back ? -1 : 1) : 0
		case `both`:
			return back ? -1 : 1
		case `grid`:
			return sideways ? (back ? -1 : 1) : back ? -columns : columns
	}
}

let ids = 0

/**
 * Put one cursor over `container`'s items. Call `update` whenever the active
 * item may have changed, so the Tab stop or the announced item follows it.
 */
export function roving(
	container: HTMLElement,
	initial: RovingOptions,
): Binding<RovingOptions> {
	let options = initial
	let search: Typeahead = TYPEAHEAD_START

	const skips = (item: HTMLElement): boolean => (options.skip ?? disabled)(item)

	/** The next item from `from`, `step` at a time, that is not skipped. */
	const seek = (
		items: readonly HTMLElement[],
		from: number,
		step: number,
	): number => {
		const count = items.length
		let at = from
		for (let tries = 0; tries < count; tries++) {
			at += step
			if (at < 0 || at >= count) {
				if (options.loop !== true) return -1
				at = (at + count) % count
			}
			const item = items[at]
			if (item !== undefined && !skips(item)) return at
		}
		return -1
	}

	const enabled = (): boolean => options.enabled?.() !== false

	const sync = (): void => {
		const items = options.items()
		const active = enabled() ? options.active() : -1
		if ((options.mode ?? `focus`) === `focus`) {
			const stop =
				active >= 0 && active < items.length
					? active
					: items.findIndex((item) => !skips(item))
			items.forEach((item, index) => {
				item.tabIndex = index === stop ? 0 : -1
			})
			return
		}
		const item = items[active]
		if (item === undefined) {
			container.removeAttribute(`aria-activedescendant`)
			return
		}
		if (item.id === ``) item.id = `overlake-roving-${++ids}`
		container.setAttribute(`aria-activedescendant`, item.id)
	}

	const move = (index: number, cause: RovingCause): void => {
		const items = options.items()
		const item = items[index]
		if (item === undefined) return
		options.onMove(index, item, cause)
		if ((options.mode ?? `focus`) === `focus` && cause === `keys`) {
			item.tabIndex = 0
			item.focus()
		} else item.scrollIntoView({ block: `nearest`, inline: `nearest` })
		sync()
	}

	const keydown = (event: KeyboardEvent): void => {
		const key = keyOf(event)
		if (key === undefined || !enabled()) return
		const items = options.items()
		const active = options.active()
		const way = direction(key, options.surface)
		// On the desk, a letter typed into a field is a letter.
		const typed = key.length === 1 && isTyping(event.target)
		let next = -1
		if (way !== undefined && !typed && !event.shiftKey) {
			const step = stepOf(
				way,
				options.orientation ?? `vertical`,
				options.columns ?? 1,
				getComputedStyle(container).direction === `rtl`,
			)
			if (step === 0) return
			next = seek(items, active, step)
			// Nowhere to go is still the arrow's to have.
			event.preventDefault()
		} else if (edge(key) !== undefined && !isTyping(event.target)) {
			next =
				edge(key) === `first`
					? seek(items, -1, 1)
					: seek(items, items.length, -1)
			event.preventDefault()
		} else if (
			options.surface === `phone` &&
			options.label !== undefined &&
			key.length === 1 &&
			!isTyping(event.target)
		) {
			const labels = items.map((item) =>
				skips(item) ? undefined : options.label?.(item),
			)
			const found = typeahead(search, key, event.timeStamp, labels, active)
			search = found.state
			if (found.index === undefined) return
			next = found.index
			event.preventDefault()
		} else return
		if (next !== -1 && next !== active) move(next, `keys`)
	}

	const pointermove = (event: PointerEvent): void => {
		if (options.surface !== `desk` || options.followPointer === false) return
		if (!enabled()) return
		if (event.movementX === 0 && event.movementY === 0) return
		const items = options.items()
		const target = event.target instanceof Element ? event.target : null
		const index = items.findIndex((item) => item.contains(target))
		const item = items[index]
		if (item === undefined || index === options.active() || skips(item)) return
		options.onMove(index, item, `pointer`)
		sync()
	}

	container.addEventListener(`keydown`, keydown)
	// Heard everywhere, since a combobox's items are not inside its field.
	document.addEventListener(`pointermove`, pointermove)
	sync()

	return {
		update(next) {
			options = next
			sync()
		},
		dispose() {
			container.removeEventListener(`keydown`, keydown)
			document.removeEventListener(`pointermove`, pointermove)
		},
	}
}
