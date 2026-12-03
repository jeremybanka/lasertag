import { atomFamily } from "atom.io"

/** Whether a `ListPicker` is unfolded, and which item it has chosen. */
export type ListPickerState = { open: boolean; index: number }

/**
 * State for each `ListPicker`. A picker with a `name` is keyed by it, so
 * other components can read its choice; an unnamed picker keeps its own.
 */
export const listPickerAtoms = atomFamily<ListPickerState, string>({
	key: `overlakeListPicker`,
	default: { open: false, index: 0 },
})

/** Choose an item and fold the picker. Pass the result to a setter. */
export function pickListItem(
	index: number,
): (now: ListPickerState) => ListPickerState {
	return () => ({ open: false, index })
}
