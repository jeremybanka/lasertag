/*
 * What is wrong with a disc, before it is pressed. A player cannot say that a
 * button leads nowhere: it only does nothing. So it is said here.
 */
import { meet } from "./boxes.ts"
import { buttonsOf } from "./buttons.ts"
import type { Disc, Goal } from "./disc.ts"
import { menuNamed, menuWidth, MENU_HEIGHT, trackNamed } from "./disc.ts"
import { buttonArea } from "./highlight.ts"
import type { Footage } from "./protocol.ts"
import { leavesOf } from "./tree.ts"

export type Fault = {
	/**
	 * A disc with a `danger` cannot be pressed, or does not work. A `pest` is
	 * worth a look, and may be just what is wanted.
	 */
	kind: `danger` | `pest`
	say: string
	menu?: string
	item?: string
	track?: string
}

/**
 * What a disc's format has room for.
 *
 * @internal
 */
export const MOST = {
	/** Wide menus have each button twice, for the television that is not wide. */
	buttons: { square: 36, wide: 18 },
	tracks: 99,
	chapters: 99,
} as const

/** Smaller type than this is hard to read from across a room. */
const LEAST_TYPE = 28

/** The share of each side that an old television may not show. */
const SAFE = 0.05

/** What a disc holds, in bytes: a DVD+R, the smaller of the two kinds. */
export const DISC_ROOM = 4_700_372_992

/** Bits a second: what a player can keep up with, and what still looks well. */
const RATE = { most: 8_000_000, least: 2_500_000, sound: 192_000 } as const

export function trackSeconds(disc: Disc): number {
	return disc.tracks.reduce(
		(sum, { from, to }) => sum + Math.max(0, to - from),
		0,
	)
}

/** The picture's bits a second, so that all the tracks go on one disc. */
export function pictureRate(seconds: number): number {
	if (seconds <= 0) return RATE.most
	// A twentieth is left for the menus and for the way it is packed.
	const rate = (DISC_ROOM * 8 * 0.95) / seconds - RATE.sound
	return Math.round(Math.min(RATE.most, rate) / 1000) * 1000
}

export function faultsOf(disc: Disc, footage: readonly Footage[]): Fault[] {
	const faults: Fault[] = []
	const say = (
		kind: Fault[`kind`],
		words: string,
		at: Partial<Fault> = {},
	): void => {
		faults.push({ kind, say: words, ...at })
	}
	const width = menuWidth(disc)
	const reached = new Set<string>([disc.menus[0]?.id ?? ``])
	const lost = (goal: Goal): boolean =>
		`menu` in goal
			? menuNamed(disc, goal.menu) === undefined
			: trackNamed(disc, goal.track)?.chapters[goal.chapter] === undefined

	if (disc.tracks.length === 0) say(`danger`, `the disc has no track to play`)
	if (disc.tracks.length > MOST.tracks)
		say(`danger`, `a disc has ${MOST.tracks} tracks at most`)

	for (const menu of disc.menus) {
		const buttons = buttonsOf(menu.items)
		const at = { menu: menu.id }
		const most = MOST.buttons[disc.shape]
		if (buttons.length === 0) say(`danger`, `${menu.name} has no button`, at)
		if (buttons.length > most)
			say(`danger`, `${menu.name} has over ${most} buttons`, at)
		for (const [index, { box, goal, id, name }] of buttons.entries()) {
			const here = { ...at, item: id }
			if (lost(goal)) say(`danger`, `${name} leads to what is gone`, here)
			reached.add(`menu` in goal ? goal.menu : goal.track)
			const area = buttonArea(disc.highlight.look, box)
			const over = buttons
				.slice(index + 1)
				.find((each) => meet(area, buttonArea(disc.highlight.look, each.box)))
			if (over !== undefined)
				say(`danger`, `${name} and ${over.name} overlap`, here)
			if (
				box.x < width * SAFE ||
				box.y < MENU_HEIGHT * SAFE ||
				box.x + box.width > width * (1 - SAFE) ||
				box.y + box.height > MENU_HEIGHT * (1 - SAFE)
			)
				say(`pest`, `${name} is close to the edge`, here)
		}
		for (const leaf of leavesOf(menu.items)) {
			const here = { ...at, item: leaf.id }
			if (leaf.kind === `words` && leaf.size < LEAST_TYPE)
				say(`pest`, `${leaf.name} is small to read`, here)
			if (leaf.kind === `footage` && trackNamed(disc, leaf.track) === undefined)
				say(`danger`, `${leaf.name} shows a track that is gone`, here)
		}
	}
	for (const menu of disc.menus)
		if (!reached.has(menu.id))
			say(`pest`, `nothing leads to ${menu.name}`, { menu: menu.id })
	for (const [index, track] of disc.tracks.entries()) {
		const at = { track: track.id }
		const file = footage.find(({ id }) => id === track.footage)
		if (file === undefined)
			say(`danger`, `${track.name} has lost its footage`, at)
		else if (file.state === `failed`)
			say(`danger`, `${track.name} could not be read`, at)
		if (track.to - track.from < 1)
			say(`danger`, `${track.name} is too short`, at)
		if (track.chapters.length > MOST.chapters)
			say(`danger`, `${track.name} has over ${MOST.chapters} chapters`, at)
		const before = disc.tracks[index - 1]
		if (!reached.has(track.id) && before?.then !== `next`)
			say(`pest`, `nothing leads to ${track.name}`, at)
	}
	if (disc.tracks.length > 0 && pictureRate(trackSeconds(disc)) < RATE.least)
		say(`danger`, `the tracks are too long for one disc`)
	return faults.sort((a, b) =>
		a.kind === b.kind ? 0 : a.kind === `danger` ? -1 : 1,
	)
}
