import { atomFamily } from "atom.io"

/** Whether an `AppBar` is raised. Keyed by the bar's name or its own id. */
export const appBarOpenAtoms = atomFamily<boolean, string>({
	key: `overlakeAppBarOpen`,
	default: false,
})

/** Where a `ContextMenu` unfolds, in viewport pixels. */
export type ContextMenuState = {
	open: boolean
	/** `below` hangs from the target's bottom edge; `above` stands on its top. */
	side: `below` | `above`
	edge: number
	left: number
	/** Where its target starts: it is moved no further left than this. */
	lead: number
}

/** State for each `ContextMenu`, keyed by the menu's own id. */
export const contextMenuAtoms = atomFamily<ContextMenuState, string>({
	key: `overlakeContextMenu`,
	default: { open: false, side: `below`, edge: 0, left: 0, lead: 0 },
})

/** Whether a `LongList` has its jump list out. Keyed by the list's name or own id. */
export const jumpListOpenAtoms = atomFamily<boolean, string>({
	key: `overlakeJumpListOpen`,
	default: false,
})

/** The group whose header brought a `LongList`'s jump list out. Keyed the same way. */
export const jumpListFromAtoms = atomFamily<number, string>({
	key: `overlakeJumpListFrom`,
	default: 0,
})

/** How long the text in a `TextBox` with a `maxLength` is. Keyed by the box's own id. */
export const textLengthAtoms = atomFamily<number, string>({
	key: `overlakeTextLength`,
	default: 0,
})
