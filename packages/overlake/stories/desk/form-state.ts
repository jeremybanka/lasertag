/* cspell:disable -- invented stops */
import { atom, atomFamily, resetState } from "atom.io"

const TEXT: Record<string, string> = {
	from: `Harbour East`,
	to: `Kyoto`,
	leaving: `2026-12-04`,
	returning: `2026-12-18`,
	fare: `standard`,
	by: `mail`,
	note: ``,
	card: `9930 2204 18`,
	coach: ``,
	"coast-runs": `all day`,
	"hill-runs": `all day`,
	"ring-runs": `peaks`,
	"night-runs": `nights`,
}
const FLAGS: Record<string, boolean> = {
	flexible: true,
	delays: true,
	platforms: false,
	quiet: false,
	bicycle: false,
	strikes: false,
	"coast-notices": true,
	"hill-notices": true,
	"ring-notices": false,
	"night-notices": true,
}
const NUMBERS: Record<string, number> = {
	seats: 2,
	notice: 30,
	chime: 6,
	"coast-every": 12,
	"hill-every": 20,
	"ring-every": 8,
	"night-every": 60,
}

/** Every stop a trip can end at, for the picker. */
export const STOPS = [
	`Accra`,
	`Ankara`,
	`Beirut`,
	`Chennai`,
	`Harbour East`,
	`Harbour West`,
	`Kyoto`,
	`Lisbon`,
	`Oslo`,
	`Prague`,
	`Recife`,
	`Taipei`,
]

/** What each control on the form holds, by the control's name. */
export const formTextAtoms = atomFamily<string, string>({
	key: `deskFormText`,
	default: (name) => TEXT[name] ?? ``,
})

export const formFlagAtoms = atomFamily<boolean, string>({
	key: `deskFormFlag`,
	default: (name) => FLAGS[name] ?? false,
})

export const formNumberAtoms = atomFamily<number, string>({
	key: `deskFormNumber`,
	default: (name) => NUMBERS[name] ?? 0,
})

/** A picker's list: whether it is out, what has been typed, which is lit. */
export type FormPickerState = { open: boolean; query: string; index: number }

export const formPickerAtoms = atomFamily<FormPickerState, string>({
	key: `deskFormPicker`,
	default: { open: false, query: ``, index: 0 },
})

/** A date field: whether its calendar is out, and the digits typed so far. */
export type FormDateState = { open: boolean; typed: string }

export const formDateAtoms = atomFamily<FormDateState, string>({
	key: `deskFormDate`,
	default: { open: false, typed: `` },
})

/**
 * What was last done at a row, by the row's name. The row says it in its
 * own remark: a desk has no line somewhere else for news.
 */
export const formNoteAtoms = atomFamily<string, string>({
	key: `deskFormNote`,
	default: ``,
})

/**
 * Which column a folded sheet is turned to, by the column's title. A window
 * too narrow for a sheet's columns shows as many as fit and names the rest.
 */
export const sheetPivotAtom = atom<string>({
	key: `deskSheetPivot`,
	default: ``,
})

/** Where a sheet has room for two columns, the two it shows. */
export const sheetPairAtom = atom<string[]>({
	key: `deskSheetPair`,
	default: [],
})

/** Put the form back as it began. */
export function resetForm(): void {
	for (const name of Object.keys(TEXT)) {
		resetState(formTextAtoms, name)
		resetState(formPickerAtoms, name)
		resetState(formDateAtoms, name)
	}
	for (const name of Object.keys(FLAGS)) resetState(formFlagAtoms, name)
	for (const name of Object.keys(NUMBERS)) resetState(formNumberAtoms, name)
	resetState(formNoteAtoms, `book`)
}

/** What is being typed into a number, until it is done with. */
export const formDraftAtoms = atomFamily<string | undefined, string>({
	key: `formDraft`,
	default: undefined,
})
