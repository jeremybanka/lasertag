import { atomFamily } from "atom.io"

/**
 * The selected item of a `PivotView`, the one it came from, and which way it
 * turned. Forward is the way a flick to the left goes: the old item leaves to
 * the left and the new one arrives from the right.
 */
export type PivotSelection = {
	index: number
	previous: number
	direction: `backward` | `forward`
}

/**
 * Selection for each `PivotView`. A pivot with a `name` is keyed by it, so
 * other components can read or move it; an unnamed pivot keeps its own.
 */
export const pivotAtoms = atomFamily<PivotSelection, string>({
	key: `overlakePivot`,
	default: { index: 0, previous: 0, direction: `forward` },
})

/**
 * Select an item. Pass the result to a `pivotAtoms` setter. A pivot is a
 * wheel, so any item can be reached either way: forward unless you say
 * otherwise, as when a header is pressed.
 */
export function pivotTo(
	index: number,
	direction: `backward` | `forward` = `forward`,
): (now: PivotSelection) => PivotSelection {
	return (now) =>
		now.index === index ? now : { index, previous: now.index, direction }
}
