import { atomFamily, setState } from "atom.io"

/** The part that is in front, at each bench that has room for only one. */
export const partAtoms = atomFamily<string | undefined, string>({
	key: `part`,
	default: undefined,
})

/** Bring a part of a bench to the front. Where all are in view, it is there. */
export function bringPart(bench: string, part: string): void {
	setState(partAtoms, bench, part)
}
