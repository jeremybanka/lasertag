/**
 * Finding an item by typing its name. Pure functions, so the rules can be
 * tested without a browser.
 *
 * - On the phone, a keyboard's letters go to the first item whose label
 *   begins with what has been typed in the last second, as Radix and the
 *   WAI-ARIA practices have it. Typing one letter over and over goes through
 *   the items that begin with it, one at a time.
 * - On the desk a letter is a command, so typing goes somewhere only where
 *   it is asked for: a picker narrows its list to what has been typed, and
 *   after `g` a letter is a place to go to, not a command.
 */

/** How long a pause starts a new search, in milliseconds. */
export const TYPEAHEAD_RESET = 1000

/** On the desk, the key that makes the next letter a place to go to. */
export const DESK_JUMP_KEY = `g`

export type Typeahead = {
	/** What has been typed so far. */
	query: string
	/** When the last key was typed, in milliseconds. */
	at: number
}

export const TYPEAHEAD_START: Typeahead = { query: ``, at: -Infinity }

/**
 * Take one key into the search and say which item it lands on.
 *
 * `labels` are the items' names in order; an `undefined` label is an item
 * that cannot be gone to. `current` is the index of the item the cursor is
 * on, or -1. `index` is `undefined` when nothing matches, or when the match
 * is the item already under the cursor.
 *
 * Space searches only once something has been typed, so a space on its own
 * can still choose the item under the cursor.
 */
export function typeahead(
	state: Typeahead,
	key: string,
	now: number,
	labels: readonly (string | undefined)[],
	current: number,
): { state: Typeahead; index: number | undefined } {
	if (key.length !== 1) return { state, index: undefined }
	const fresh = now - state.at > TYPEAHEAD_RESET
	if (key === ` ` && (fresh || state.query === ``)) {
		return { state: TYPEAHEAD_START, index: undefined }
	}
	const query = (fresh ? `` : state.query) + key.toLowerCase()
	const next = { query, at: now }
	const first = query[0] ?? ``
	const repeated = query.length > 1 && query === first.repeat(query.length)
	const search = repeated ? first : query
	const count = labels.length
	const start = Math.max(current, 0)
	// One letter looks past the item under the cursor, so pressing it again
	// goes on to the next item that begins with it.
	const skipCurrent = search.length === 1
	for (let step = 0; step < count; step++) {
		const index = (start + step) % count
		if (skipCurrent && index === current) continue
		const label = labels[index]
		if (label?.toLowerCase().startsWith(search)) {
			return { state: next, index: index === current ? undefined : index }
		}
	}
	return { state: next, index: undefined }
}

/**
 * The desk's picker: the items whose labels contain what has been typed,
 * in their order, without regard to case. Nothing typed keeps every item.
 */
export function narrow(items: readonly string[], query: string): string[] {
	const wanted = query.trim().toLowerCase()
	if (wanted === ``) return [...items]
	return items.filter((item) => item.toLowerCase().includes(wanted))
}
