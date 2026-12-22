import type { AtomIOToken } from "atom.io"
import { atomFamily } from "atom.io"
import { storageSync } from "atom.io/web"

import type { Hotbar } from "../foundations/index.ts"
import { readHotbar } from "../foundations/index.ts"

/*
 * What the parts of a desk keep to themselves while they are on the page.
 * Each is keyed by its owner's own id, and goes when its owner does. The
 * hotbar is the exception: it is a person's, by the name of the page, and is
 * kept between visits.
 */

/**
 * The palette: whether it is there, what is typed, which command is offered
 * first, and, while a command is being pinned, which one. While it is
 * leaving it has done its work, and only its storyboard is left: another
 * one where a command was taken.
 */
export type PaletteState = {
	stage: `away` | `leaving` | `open`
	query: string
	index: number
	pinning: string | undefined
	taken: boolean
}

export const PALETTE_AWAY: PaletteState = {
	stage: `away`,
	query: ``,
	index: 0,
	pinning: undefined,
	taken: false,
}

export const paletteAtoms = atomFamily<PaletteState, string>({
	key: `overlakeDeskPalette`,
	default: PALETTE_AWAY,
})

/** A browser that keeps nothing keeps the figures for this visit only. */
const forgiving = {
	getItem: (key) => {
		try {
			return localStorage.getItem(key)
		} catch {
			return null
		}
	},
	setItem: (key, value) => {
		try {
			localStorage.setItem(key, value)
		} catch {}
	},
	removeItem: (key) => {
		try {
			localStorage.removeItem(key)
		} catch {}
	},
} satisfies Partial<Storage>

/**
 * What a person has pinned to the figures, and to Shift and each, by the name
 * of the page; `null` until they pin something. `useCommands` has what the
 * figures hold until then.
 */
export const hotbarAtoms = atomFamily<Hotbar | null, string>({
	key: `overlakeDeskHotbar`,
	default: null,
	effects: (name) => [
		storageSync<Hotbar | null>(
			forgiving as Storage,
			{
				stringify: (hotbar) => JSON.stringify(hotbar),
				parse: (kept) => readHotbar(kept) ?? null,
			},
			`overlake:hotbar:${name}`,
		),
	],
})

/** Whether Shift is held down. */
export const shiftAtoms = atomFamily<boolean, string>({
	key: `overlakeDeskShift`,
	default: false,
})

/** Whether a fold is open. */
export const foldAtoms = atomFamily<boolean, string>({
	key: `overlakeDeskFold`,
	default: false,
})

/** A date field: whether its calendar is out, and the digits typed so far. */
export const dateFieldAtoms = atomFamily<
	{ open: boolean; typed: string },
	string
>({
	key: `overlakeDeskDate`,
	default: { open: false, typed: `` },
})

/** What is being typed into a number, until it is done with. */
export const numberDraftAtoms = atomFamily<string | undefined, string>({
	key: `overlakeDeskNumberDraft`,
	default: undefined,
})

/**
 * What a folded sheet is turned to: the column in front, by its title, and
 * the two that show where there is room for two.
 */
export type SheetState = { front: string; pair: readonly string[] }

export const sheetAtoms = atomFamily<SheetState, string>({
	key: `overlakeDeskSheet`,
	default: { front: ``, pair: [] },
})

/**
 * Whether the index is out, the group it hangs from, the letter lit in it,
 * and the row the cursor was last on.
 */
export type JumpListState = {
	open: boolean
	group: string
	lit: string
	cursor: string
}

export const jumpListAtoms = atomFamily<JumpListState, string>({
	key: `overlakeDeskJumpList`,
	default: { open: false, group: ``, lit: ``, cursor: `` },
})

/** A picker's list: whether it is out, what has been typed, which is lit. */
export type PickerState = { open: boolean; query: string; index: number }

export const pickerAtoms = atomFamily<PickerState, string>({
	key: `overlakeDeskPicker`,
	default: { open: false, query: ``, index: 0 },
})

/** The rows that are drawn, by their places in the list, and how tall one is. */
export type DrawnRows = { from: number; to: number; height: number }

export const drawnRowsAtoms = atomFamily<DrawnRows, string>({
	key: `overlakeDeskDrawnRows`,
	default: { from: 0, to: 60, height: 0 },
})

/**
 * Every state the components of `overlake/desk` use, to install in a store of
 * the application's own: `silo.install(deskStates)`. `overlakeStates` has
 * those of `overlake`.
 */
export const deskStates: AtomIOToken[] = [
	paletteAtoms,
	hotbarAtoms,
	shiftAtoms,
	foldAtoms,
	dateFieldAtoms,
	numberDraftAtoms,
	sheetAtoms,
	jumpListAtoms,
	pickerAtoms,
	drawnRowsAtoms,
]
