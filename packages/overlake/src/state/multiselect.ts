import { atomFamily } from "atom.io"

/**
 * A `MultiselectList`: whether its check boxes are out, and the ids of the
 * rows that are checked.
 */
export type MultiselectState = { selecting: boolean; selected: string[] }

/**
 * State for each `MultiselectList`, keyed by its `name`, so an application
 * bar can bring the check boxes out and act on what is checked.
 */
export const multiselectAtoms = atomFamily<MultiselectState, string>({
	key: `overlakeMultiselect`,
	default: { selecting: false, selected: [] },
})

/**
 * Check a row, or uncheck it. Checking one brings every check box out;
 * unchecking the last puts them away. Pass the result to a setter.
 */
export function toggleSelected(
	id: string,
): (now: MultiselectState) => MultiselectState {
	return (now) => {
		const selected = now.selected.includes(id)
			? now.selected.filter((each) => each !== id)
			: [...now.selected, id]
		return { selecting: selected.length > 0, selected }
	}
}

/** Bring the check boxes out with nothing checked, or put them away. */
export function setSelecting(
	selecting: boolean,
): (now: MultiselectState) => MultiselectState {
	return () => ({ selecting, selected: [] })
}
