import { atomFamily } from "atom.io"

/** Whether a `DeskFold` is open. Keyed by the fold's name. */
export const deskFoldAtoms = atomFamily<boolean, string>({
	key: `deskFold`,
	default: false,
})

/**
 * A jump list: whether its index is out, the group the index hangs from, the
 * letter lit in it, and the row the cursor was last on.
 */
export type JumpListState = {
	open: boolean
	group: string
	lit: string
	cursor: string
}

export const jumpListAtoms = atomFamily<JumpListState, string>({
	key: `deskJumpList`,
	default: { open: false, group: ``, lit: ``, cursor: `` },
})
