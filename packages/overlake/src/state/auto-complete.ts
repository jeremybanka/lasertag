import { atomFamily } from "atom.io"

/**
 * An `AutoCompleteBox`: what has been typed, whether its suggestions are
 * out, and which of them is lit, or -1 for none.
 */
export type AutoCompleteState = { text: string; open: boolean; active: number }

/**
 * State for each `AutoCompleteBox`. A box with a `name` is keyed by it, so
 * other components can read what was typed; an unnamed box keeps its own.
 */
export const autoCompleteAtoms = atomFamily<AutoCompleteState, string>({
	key: `overlakeAutoComplete`,
	default: { text: ``, open: false, active: -1 },
})

/** How a suggestion is matched to what has been typed. */
export type AutoCompleteFilter = `starts` | `contains` | `words`

/**
 * The items that match `text`, in their own order, at most `limit` of them.
 * `starts` matches the beginning of an item, `contains` anywhere in it, and
 * `words` the beginning of any word in it. Case is ignored. Nothing typed
 * matches nothing.
 */
export function suggest(
	items: readonly string[],
	text: string,
	filter: AutoCompleteFilter,
	limit: number,
): string[] {
	const typed = text.trim().toLowerCase()
	if (typed === ``) return []
	const matches = (item: string): boolean => {
		const name = item.toLowerCase()
		switch (filter) {
			case `starts`:
				return name.startsWith(typed)
			case `contains`:
				return name.includes(typed)
			case `words`:
				return name.split(/\s+/).some((word) => word.startsWith(typed))
		}
	}
	return items.filter(matches).slice(0, limit)
}
