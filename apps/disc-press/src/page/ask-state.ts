/** What the bar is asking, while it is: a name, or one of a few things. */
import { atom, setState } from "atom.io"

/** What is being named, and the name so far. */
export type Naming = { what: `disc` | `item`; value: string }
export const namingAtom = atom<Naming | undefined>({
	key: `naming`,
	default: undefined,
})

export type Choosing =
	| `align`
	| `disc`
	| `drive`
	| `footage`
	| `forget`
	| `shape`
export const choosingAtom = atom<Choosing | undefined>({
	key: `choosing`,
	default: undefined,
})

export function choose(what: Choosing | undefined): void {
	setState(choosingAtom, what)
}
export function name(what: Naming[`what`], value: string): void {
	setState(namingAtom, { what, value })
}
