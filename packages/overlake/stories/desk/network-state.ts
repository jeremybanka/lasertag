/* cspell:disable -- invented stops */
import { atom, resetState } from "atom.io"

import type { JumpGroup } from "./JumpList.tsx"
import { deskFoldAtoms, jumpListAtoms } from "./list-state.ts"

/** The lines of the network, and how often each runs to begin with. */
export const NETWORK_LINES = [`coast`, `hill`, `ring`, `night`]

/** Every stop, in order. Some letters have none, as in any real list. */
const STOPS = [
	`Abbey Road`,
	`Alder Quay`,
	`Anchor Street`,
	`Arbor Hill`,
	`Bay Terrace`,
	`Beacon Point`,
	`Birch Lane`,
	`Bridge End`,
	`Brook Green`,
	`Canal Side`,
	`Cedar Row`,
	`Chapel Field`,
	`Copper Mill`,
	`Dock Nine`,
	`Drovers Gate`,
	`Dune Halt`,
	`East Shore`,
	`Elm Court`,
	`Ember Works`,
	`Ferry Landing`,
	`Fir Close`,
	`Foundry Yard`,
	`Garden Reach`,
	`Glass House`,
	`Granary`,
	`Harbour East`,
	`Harbour West`,
	`Heron Marsh`,
	`Hill Top`,
	`Iron Bridge`,
	`Island View`,
	`Kiln Road`,
	`Kyoto Street`,
	`Lantern Square`,
	`Lime Wharf`,
	`Lower Field`,
	`Market Cross`,
	`Meadow Bank`,
	`Mill Race`,
	`Museum`,
	`North Gate`,
	`Nursery Lane`,
	`Oak Park`,
	`Old Pier`,
	`Orchard Way`,
	`Paper Mill`,
	`Pine Ridge`,
	`Post Office`,
	`Priory`,
	`Reservoir`,
	`Rope Walk`,
	`Rowan Street`,
	`Salt Flats`,
	`Signal Box`,
	`South Gate`,
	`Station Road`,
	`Stone Cross`,
	`Tannery`,
	`Tide Mill`,
	`Tower Green`,
	`Viaduct`,
	`Vine Street`,
	`Water Lane`,
	`West Shore`,
	`Willow Bend`,
	`Works Gate`,
]

/** The lines that call at a stop: one for most, two for every third. */
export function linesAt(stop: string): string[] {
	const index = STOPS.indexOf(stop)
	const first = NETWORK_LINES[index % NETWORK_LINES.length] ?? ``
	const second = NETWORK_LINES[(index + 2) % NETWORK_LINES.length] ?? ``
	return index % 3 === 0 ? [first, second] : [first]
}

/** How many stops a line calls at. */
export function stopsOn(line: string): number {
	return STOPS.filter((stop) => linesAt(stop).includes(line)).length
}

/**
 * The stops under their first letters, with the closed ones struck. A stop
 * that something was just done to says so in its own remark.
 */
export function stopGroups(
	closed: readonly string[],
	note: NetworkNote,
): JumpGroup[] {
	const groups: JumpGroup[] = []
	for (const stop of STOPS) {
		const label = stop.charAt(0).toLowerCase()
		const struck = closed.includes(stop)
		const row = {
			name: stop,
			remark:
				note.at === stop
					? note.text
					: struck
						? `closed`
						: linesAt(stop).join(`, `),
			struck,
		}
		const last = groups.at(-1)
		if (last?.label === label) last.rows.push(row)
		else groups.push({ label, rows: [row] })
	}
	return groups
}

/** The stops that have been closed and not yet published. */
export const closedStopsAtom = atom<string[]>({
	key: `deskNetworkClosed`,
	default: [],
})

/**
 * The last thing that was done, and where: a stop's name, or `pending` for
 * the sheet's own buttons. It is said there, in that row's remark, and
 * nowhere else.
 */
export type NetworkNote = { at: string; text: string }

export const networkNoteAtom = atom<NetworkNote>({
	key: `deskNetworkNote`,
	default: { at: ``, text: `` },
})

/** What is being asked, if anything. The question stays while it leaves. */
export type NetworkQuestion = {
	open: boolean
	about: `close` | `discard` | `nothing` | `publish`
	stop: string
}

export const networkQuestionAtom = atom<NetworkQuestion>({
	key: `deskNetworkQuestion`,
	default: { open: false, about: `nothing`, stop: `` },
})

/** Put the network back as it began. */
export function resetNetwork(): void {
	resetState(closedStopsAtom)
	resetState(networkQuestionAtom)
	resetState(networkNoteAtom)
	resetState(jumpListAtoms, `stops`)
	for (const line of NETWORK_LINES) resetState(deskFoldAtoms, line)
}
