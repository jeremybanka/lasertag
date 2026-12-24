/** Choosing a piece of a track: one frame, or a clip that goes round. */
import { atom, getState, selector, setState } from "atom.io"

import { within } from "../model/boxes.ts"
import type { Disc, FootageItem, Item, Track } from "../model/disc.ts"
import { trackNamed } from "../model/disc.ts"
import type { Piece } from "./disc-state.ts"
import { discSelector, editItem, heldItemsSelector } from "./disc-state.ts"

/** How much of the track the strip is of. */
export const NEARNESS = [`all`, `minute`, `moment`] as const
export type Nearness = (typeof NEARNESS)[number]
const LONG: Readonly<Record<Nearness, number>> = {
	all: Infinity,
	minute: 60,
	moment: 6,
}
/** A clip is at least this long, and this long to begin with. */
const LEAST = 0.5
const CLIP = 6

export const nearAtom = atom<Nearness>({ key: `near`, default: `all` })
/** The piece that is being chosen, while no piece on the menu is in hand. */
const chosenAtom = atom<Partial<Piece>>({ key: `chosen`, default: {} })
/** Which end of a clip is looked at. */
export const endAtom = atom<`at` | `to`>({ key: `end`, default: `at` })
/** A piece on its way to the menu, and where the pointer has it. */
export const carriedAtom = atom<
	{ piece: Piece; x: number; y: number } | undefined
>({ key: `carried`, default: undefined })

/** The piece of footage on the menu that is in hand, if just one is. */
export const pieceInHandSelector = selector<FootageItem | undefined>({
	key: `pieceInHand`,
	get: ({ get }) => {
		const held = get(heldItemsSelector) as Item[]
		return held.length === 1 && held[0]?.kind === `footage`
			? held[0]
			: undefined
	},
})

/**
 * What the reel shows: the piece in hand on the menu, so that another frame of
 * it can be found, or else the one that is being chosen.
 */
export const pieceSelector = selector<Piece | undefined>({
	key: `piece`,
	get: ({ get }) => {
		const item = get(pieceInHandSelector) as FootageItem | undefined
		if (item !== undefined)
			return { track: item.track, at: item.at, to: item.to }
		const disc = get(discSelector) as Disc | undefined
		const chosen = get(chosenAtom)
		const track = disc && (trackNamed(disc, chosen.track) ?? disc.tracks[0])
		if (track === undefined) return undefined
		const same = chosen.track === track.id
		return {
			track: track.id,
			at: same ? (chosen.at ?? track.from) : track.from,
			to: same ? chosen.to : undefined,
		}
	},
})

/** The stretch of the track that the strip is of. */
export function stretchOf(
	track: Pick<Track, `from` | `to`>,
	at: number,
	near: Nearness,
): { from: number; to: number } {
	const long = LONG[near]
	const whole = track.to - track.from
	if (long >= whole) return { from: track.from, to: track.to }
	const page = Math.floor(
		(within(at, track.from, track.to) - track.from) / long,
	)
	const from = Math.min(track.from + page * long, track.to - long)
	return { from, to: from + long }
}

function change(what: Partial<Piece>): void {
	const item = getState(pieceInHandSelector) as FootageItem | undefined
	const piece = getState(pieceSelector)
	if (piece === undefined) return
	if (item !== undefined) editItem(item, `cut`, what)
	else setState(chosenAtom, { ...piece, ...what })
}

const tenth = (time: number): number => Math.round(time * 100) / 100

const trackNow = (): Track | undefined => {
	const disc = getState(discSelector) as Disc | undefined
	return disc && trackNamed(disc, getState(pieceSelector)?.track)
}

export function chooseTrack({ from, id }: Pick<Track, `from` | `id`>): void {
	const { to } = getState(pieceSelector) ?? {}
	change({
		track: id,
		at: from,
		to: to === undefined ? undefined : from + CLIP,
	})
}

/** Go to a frame. A clip comes along, as long as it was. */
export function chooseFrame(time: number): void {
	const track = trackNow()
	const piece = getState(pieceSelector)
	if (track === undefined || piece === undefined) return
	const long = piece.to === undefined ? 0 : piece.to - piece.at
	const at = tenth(within(time, track.from, track.to - Math.max(long, 0.1)))
	setState(endAtom, `at`)
	change(piece.to === undefined ? { at } : { at, to: tenth(at + long) })
}

/** Move one end of the clip, and leave the other. */
export function chooseEnd(end: `at` | `to`, time: number): void {
	const track = trackNow()
	const piece = getState(pieceSelector)
	if (track === undefined || piece?.to === undefined) return
	setState(endAtom, end)
	change(
		end === `at`
			? { at: tenth(within(time, track.from, piece.to - LEAST)) }
			: { to: tenth(within(time, piece.at + LEAST, track.to)) },
	)
}

export function chooseKind(kind: `clip` | `frame`): void {
	const track = trackNow()
	const piece = getState(pieceSelector)
	if (track === undefined || piece === undefined) return
	setState(endAtom, `at`)
	if (kind === `frame`) {
		change({ to: undefined })
		return
	}
	const at = tenth(within(piece.at, track.from, track.to - LEAST))
	change({ at, to: tenth(Math.min(track.to, at + CLIP)) })
}
