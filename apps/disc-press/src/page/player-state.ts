/** The disc in a player: what its remote does. */
import { atom, getState, setState } from "atom.io"

import type { Button, Way } from "../model/buttons.ts"
import { buttonsOf, buttonToward } from "../model/buttons.ts"
import type { Disc, Goal, Track } from "../model/disc.ts"
import { chapterAt, menuNamed, trackNamed } from "../model/disc.ts"
import { discSelector } from "./disc-state.ts"

export type Player = {
	/** Where it is: a menu with one of its buttons lit, or a track. */
	menu: string | undefined
	lit: number
	track: string | undefined
	/** In seconds of the track's footage. */
	time: number
	/** Goes up when it is sent to a time, and does not only come to it. */
	sent: number
	paused: boolean
	subtitles: boolean
}
const OUT: Player = {
	menu: undefined,
	lit: 0,
	track: undefined,
	time: 0,
	sent: 0,
	paused: false,
	subtitles: false,
}
export const playerAtom = atom<Player>({ key: `player`, default: OUT })

const disc = (): Disc | undefined => getState(discSelector) as Disc | undefined
const change = (what: Partial<Player>): void => {
	setState(playerAtom, (now) => ({ ...now, ...what }))
}

/** Put the disc in, as a player does: it opens at the first menu. */
export function insert(): void {
	const now = disc()
	setState(playerAtom, {
		...OUT,
		menu: now?.menus[0]?.id,
		subtitles: now?.look.on ?? false,
	})
}

function playerButtons(): Button[] {
	const now = disc()
	const menu = now && menuNamed(now, getState(playerAtom).menu)
	return menu === undefined ? [] : buttonsOf(menu.items)
}

function watchTrack(track: Track, time: number): void {
	setState(playerAtom, (now) => ({
		...now,
		menu: undefined,
		track: track.id,
		time,
		sent: now.sent + 1,
		paused: false,
	}))
}

function lead(goal: Goal | undefined): void {
	const now = disc()
	if (goal === undefined || now === undefined) return
	if (`menu` in goal) {
		if (menuNamed(now, goal.menu) !== undefined)
			change({ menu: goal.menu, track: undefined, lit: 0 })
		return
	}
	const track = trackNamed(now, goal.track)
	const at = track?.chapters[goal.chapter]?.at
	if (track !== undefined && at !== undefined) watchTrack(track, at)
}

/** The remote's ok: follow the button that is lit. In a track, stop and go. */
export function enter(): void {
	const { menu, paused } = getState(playerAtom)
	if (menu === undefined) change({ paused: !paused })
	else lead(playerButtons()[getState(playerAtom).lit]?.goal)
}

export function steer(way: Way): void {
	const { lit, menu } = getState(playerAtom)
	if (menu === undefined) return
	change({ lit: buttonToward(playerButtons(), lit, way) })
}

export function toMenu(): void {
	change({ menu: disc()?.menus[0]?.id, track: undefined, lit: 0 })
}

export function toggleSubtitles(): void {
	change({ subtitles: !getState(playerAtom).subtitles })
}

export function skip(by: -1 | 1): void {
	const now = disc()
	const { time, track: id } = getState(playerAtom)
	const track = now && trackNamed(now, id)
	if (track === undefined) return
	const at = track.chapters[Math.max(0, chapterAt(track, time) + by)]?.at
	if (at === undefined) over()
	else watchTrack(track, at)
}

/** The time that the video has come to. */
export function cameTo(time: number): void {
	const now = disc()
	const track = now && trackNamed(now, getState(playerAtom).track)
	if (track === undefined) return
	if (time >= track.to) over()
	else change({ time })
}

/** A track is over: it goes back to the first menu, or on to the next track. */
function over(): void {
	const now = disc()
	const at = now?.tracks.findIndex(
		({ id }) => id === getState(playerAtom).track,
	)
	const track = now?.tracks[at ?? -1]
	const next = now?.tracks[(at ?? -1) + 1]
	if (track?.then === `next` && next !== undefined) watchTrack(next, next.from)
	else toMenu()
}
