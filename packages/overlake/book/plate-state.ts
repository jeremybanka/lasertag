import { atomFamily } from "atom.io"

/** How often the button of a plate has been pressed, or how far it has got. */
export const stepAtoms = atomFamily<number, string>({ key: `step`, default: 0 })
/** What is written in the field of a plate. */
export const draftAtoms = atomFamily<string, string>({
	key: `draft`,
	default: `Thursday works for me, if`,
})
