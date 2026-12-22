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

/**
 * What was last done at a row, by the row's name. The row says it in its
 * own remark: a desk has no line somewhere else for news.
 */
export const formNoteAtoms = atomFamily<string, string>({
	key: `deskFormNote`,
	default: ``,
})

/** Put the form back as it began. */
export function resetForm(): void {
	for (const name of Object.keys(TEXT)) resetState(formTextAtoms, name)
	for (const name of Object.keys(FLAGS)) resetState(formFlagAtoms, name)
	for (const name of Object.keys(NUMBERS)) resetState(formNumberAtoms, name)
	resetState(formNoteAtoms, `book`)
}
