/** The disc that is being made, and what is in hand while it is. */
import { atom, getState, selector, setState } from "atom.io"
import { storageSync } from "atom.io/web"

import type { Guide } from "../model/boxes.ts"
import { buttonsOf } from "../model/buttons.ts"
import type { Fault } from "../model/checks.ts"
import { faultsOf } from "../model/checks.ts"
import type { Box, Disc, Item, Menu, Track } from "../model/disc.ts"
import {
	blankDisc,
	menuNamed,
	MENU_HEIGHT,
	menuWidth,
	newId,
	trackNamed,
} from "../model/disc.ts"
import type { Footage, SavedDisc } from "../model/protocol.ts"
import {
	changeItems,
	changeList,
	copyItem,
	findItem,
	followChapters,
	groupItems,
	inScope,
	removeItems,
	reshapeItems,
	stackItems,
	ungroupItems,
} from "../model/tree.ts"
import { ask, attempt, pressAtom, Refused } from "./link.ts"

// What there is, and what was done to it

/**
 * A step of the past: the disc as it was, and what was then done to it.
 *
 * This is not an atom.io timeline, because a timeline has a step for every
 * change. A drag is a hundred changes and one thing to undo, and each step here
 * has a name, which the bar says.
 */
type Step = { disc: Disc; deed: string }
type History = {
	disc: Disc | undefined
	past: Step[]
	future: Step[]
	/** What the last edit was to. Edits to one thing run together into a step. */
	grip: string | undefined
}
const NOTHING: History = {
	disc: undefined,
	past: [],
	future: [],
	grip: undefined,
}
export const historyAtom = atom<History>({ key: `history`, default: NOTHING })
export const discSelector = selector<Disc | undefined>({
	key: `disc`,
	get: ({ get }) => get(historyAtom).disc,
})

/** Whether the server has the disc as it is here. */
export type Keeping = `elsewhere` | `kept` | `keeping` | `lost`
export const keepingAtom = atom<Keeping>({ key: `keeping`, default: `kept` })

// What is in hand

/** The menu that is on the canvas, and the track that is on the table. */
const menuAtom = atom<string | undefined>({
	key: `menu`,
	default: undefined,
})
const trackAtom = atom<string | undefined>({
	key: `track`,
	default: undefined,
})
/** The things on the menu that are in hand, and the group they are in. */
export const heldAtom = atom<readonly string[]>({ key: `held`, default: [] })
export const scopeAtom = atom<string | undefined>({
	key: `scope`,
	default: undefined,
})
/** What is being written where it stands. */
export const writingAtom = atom<string | undefined>({
	key: `writing`,
	default: undefined,
})
export const guidesAtom = atom<Guide[]>({ key: `guides`, default: [] })
/** The box that is being drawn round things, to take them all. */
export const lassoAtom = atom<Box | undefined>({
	key: `lasso`,
	default: undefined,
})

export const GRID_STEPS = [`10`, `20`, `40`, `80`] as const
export type Grid = {
	on: boolean
	step: number
	/** Whether the edge that an old television may not show is marked. */
	edges: boolean
}
/** The grid is a person's own, and not the disc's, so the browser keeps it. */
export const gridAtom = atom<Grid>({
	key: `grid`,
	default: { on: false, step: 20, edges: true },
	effects: [
		storageSync<Grid>(globalThis.localStorage, JSON, `disc-press-grid`),
	],
})

/** The moment of each track that is being looked at, in its footage's time. */
export const momentAtom = atom<number>({ key: `moment`, default: 0 })
export const rollingAtom = atom<boolean>({ key: `rolling`, default: false })
export const cueAtom = atom<string | undefined>({
	key: `cue`,
	default: undefined,
})

export const menuInHandSelector = selector<Menu | undefined>({
	key: `menuInHand`,
	get: ({ get }) => {
		const disc = get(discSelector)
		if (disc === undefined) return undefined
		return menuNamed(disc, get(menuAtom)) ?? disc.menus[0]
	},
})
export const trackInHandSelector = selector<Track | undefined>({
	key: `trackInHand`,
	get: ({ get }) => {
		const disc = get(discSelector)
		if (disc === undefined) return undefined
		return trackNamed(disc, get(trackAtom)) ?? disc.tracks[0]
	},
})
/** What can be pressed on the canvas: what is directly in the group in hand. */
export const reachSelector = selector<readonly Item[]>({
	key: `reach`,
	get: ({ get }) =>
		inScope(get(menuInHandSelector)?.items ?? [], get(scopeAtom)),
})
export const heldItemsSelector = selector<Item[]>({
	key: `heldItems`,
	get: ({ get }) => {
		const items = get(menuInHandSelector)?.items ?? []
		return get(heldAtom).flatMap((id) => findItem(items, id) ?? [])
	},
})
export const faultsSelector = selector<Fault[]>({
	key: `faults`,
	get: ({ get }) => {
		const disc = get(discSelector)
		const press = get(pressAtom)
		// Until the server has said what it has, everything would seem lost.
		return disc === undefined || press === undefined
			? []
			: faultsOf(disc, press.footage)
	},
})

// Changing it

let timer: ReturnType<typeof setTimeout> | undefined
let edition = 0
/** How long the hands must rest before the disc is sent to be kept. */
const REST = 600

/**
 * Change the disc. `grip` says what is being changed, and while it stays the
 * same the changes are one step to undo: a drag, or a word being typed.
 */
export function edit(
	deed: string,
	grip: string | undefined,
	change: (disc: Disc) => Disc,
): void {
	setState(historyAtom, (now) => {
		if (now.disc === undefined) return now
		const disc = change(now.disc as Disc)
		if (disc === now.disc) return now
		const going = grip !== undefined && now.grip === grip
		return {
			disc,
			past: going
				? now.past
				: [...now.past, { disc: now.disc, deed }].slice(-200),
			future: [],
			grip,
		}
	})
	keepSoon()
}

/** Let go: whatever comes next is a step of its own. */
export function letGo(): void {
	if (getState(historyAtom).grip === undefined) return
	setState(historyAtom, (now) => ({ ...now, grip: undefined }))
}

function travel(way: `future` | `past`): void {
	const { disc, future, past } = getState(historyAtom)
	const step = way === `past` ? past.at(-1) : future[0]
	if (step === undefined || disc === undefined) return
	const { deed } = step
	setState(historyAtom, {
		disc: step.disc as Disc,
		past: (way === `past`
			? past.slice(0, -1)
			: [...past, { disc, deed }]) as Step[],
		future: (way === `past`
			? [{ disc, deed }, ...future]
			: future.slice(1)) as Step[],
		grip: undefined,
	})
	// What was in hand may not be there any more.
	const items = getState(menuInHandSelector)?.items ?? []
	setState(heldAtom, (held) =>
		held.filter((id) => findItem(items as Item[], id) !== undefined),
	)
	const scope = getState(scopeAtom)
	if (scope !== undefined && findItem(items as Item[], scope) === undefined)
		setState(scopeAtom, undefined)
	setState(writingAtom, undefined)
	keepSoon()
}
export const undo = (): void => travel(`past`)
export const redo = (): void => travel(`future`)

// Keeping it

function keepSoon(): void {
	clearTimeout(timer)
	if (getState(keepingAtom) !== `elsewhere`) setState(keepingAtom, `keeping`)
	timer = setTimeout(() => void keep(), REST)
}

let sending = false
async function keep(): Promise<void> {
	const { disc } = getState(historyAtom)
	if (disc === undefined || getState(keepingAtom) === `elsewhere`) return
	if (sending) {
		keepSoon()
		return
	}
	sending = true
	try {
		const kept = await ask<{ edition: number }>(
			`/api/discs/${disc.id}`,
			`PUT`,
			{ disc, edition },
		)
		if (getState(historyAtom).disc?.id === disc.id) edition = kept.edition
		if (getState(historyAtom).disc === disc) setState(keepingAtom, `kept`)
	} catch (error) {
		if (error instanceof Refused && error.status === 409)
			setState(keepingAtom, `elsewhere`)
		else {
			setState(keepingAtom, `lost`)
			timer = setTimeout(() => void keep(), 4000)
		}
	} finally {
		sending = false
	}
}

function take(saved: { disc: Disc; edition: number }): void {
	clearTimeout(timer)
	edition = saved.edition
	setState(historyAtom, { ...NOTHING, disc: saved.disc })
	setState(keepingAtom, `kept`)
	setState(menuAtom, saved.disc.menus[0]?.id)
	setState(trackAtom, saved.disc.tracks[0]?.id)
	setState(momentAtom, saved.disc.tracks[0]?.from ?? 0)
	setState(heldAtom, [])
	setState(scopeAtom, undefined)
	setState(writingAtom, undefined)
	try {
		localStorage.setItem(`disc-press-open`, saved.disc.id)
	} catch {
		// It opens the newest next time.
	}
}

export async function openDisc(id: string): Promise<void> {
	// Whatever is not kept yet is kept first.
	if (getState(keepingAtom) === `keeping`) await keep()
	take(await ask<SavedDisc>(`/api/discs/${id}`))
}

/** The disc that was open last, or the newest, or a new one. */
export async function openLast(): Promise<void> {
	const { discs } = await ask<{ discs: { id: string }[] }>(`/api/state`)
	const last = localStorage.getItem(`disc-press-open`)
	const id = discs.find((disc) => disc.id === last)?.id ?? discs[0]?.id
	if (id === undefined) newDisc()
	else await openDisc(id)
}

export function newDisc(): void {
	take({ disc: blankDisc(`new disc`), edition: 0 })
	keepSoon()
}

/** The disc was changed somewhere else too: which of the two is it to be? */
export function settle(whose: `mine` | `theirs`): void {
	const { disc } = getState(historyAtom)
	if (disc === undefined) return
	attempt(
		ask<SavedDisc>(`/api/discs/${disc.id}`).then((saved) => {
			if (whose === `theirs`) {
				take(saved)
				return
			}
			edition = saved.edition
			setState(keepingAtom, `keeping`)
			return keep()
		}),
	)
}

// The menus

const changeMenu =
	(id: string, change: (menu: Menu) => Menu) =>
	(disc: Disc): Disc => ({
		...disc,
		menus: disc.menus.map((menu) => (menu.id === id ? change(menu) : menu)),
	})

/** Change what is on the menu that is on the canvas. */
export function editItems(
	deed: string,
	grip: string | undefined,
	change: (items: Item[]) => Item[],
): void {
	const menu = getState(menuInHandSelector)
	if (menu === undefined) return
	edit(
		deed,
		grip,
		changeMenu(menu.id, (now) => ({ ...now, items: change(now.items) })),
	)
}

/** Change one thing on it, and say what was done by what was changed. */
export function editItem(
	item: Item,
	deed: string,
	change: Partial<Item>,
): void {
	const grip = `${item.id}/${Object.keys(change).join()}`
	editItems(`${deed} ${item.name}`, grip, (items) =>
		changeItems(items, [item.id], (now) => ({ ...now, ...change }) as Item),
	)
}

export function showMenu(id: string): void {
	letGo()
	setState(menuAtom, id)
	hold([])
	setState(scopeAtom, undefined)
}

export function addMenu(): void {
	const { menus = [] } = getState(historyAtom).disc ?? {}
	const taken = new Set(menus.map(({ name }) => name))
	let name = `menu ${menus.length + 1}`
	for (let next = menus.length + 2; taken.has(name); next++)
		name = `menu ${next}`
	const menu: Menu = { id: newId(), name, items: [] }
	edit(`added ${name}`, undefined, (disc) => ({
		...disc,
		menus: [...disc.menus, menu],
	}))
	showMenu(menu.id)
}

export function removeMenu({ id, name }: Pick<Menu, `id` | `name`>): void {
	const { menus = [] } = getState(historyAtom).disc ?? {}
	if (menus.length < 2) return
	const at = menus.findIndex((menu) => menu.id === id)
	edit(`removed ${name}`, undefined, (disc) => ({
		...disc,
		menus: disc.menus.filter((menu) => menu.id !== id),
	}))
	showMenu((menus[at + 1] ?? menus[at - 1])!.id)
}

/** Which menu a player opens at: the first of them. */
export function openAt({ id, name }: Pick<Menu, `id` | `name`>): void {
	edit(`opened at ${name}`, undefined, (disc) => ({
		...disc,
		menus: [
			...disc.menus.filter((menu) => menu.id === id),
			...disc.menus.filter((menu) => menu.id !== id),
		],
	}))
}

/** Make the menus wide or square, for the television it is to be seen on. */
export function reshape(shape: Disc[`shape`]): void {
	edit(`made it ${shape}`, undefined, (disc) => {
		if (disc.shape === shape) return disc
		const was = menuWidth(disc)
		const now = menuWidth({ shape })
		return {
			...disc,
			shape,
			menus: disc.menus.map((menu) => ({
				...menu,
				items: reshapeItems(menu.items, was, now),
			})),
		}
	})
}

export function hold(ids: readonly string[]): void {
	const now = getState(heldAtom)
	if (now.length === ids.length && now.every((id, at) => id === ids[at])) return
	letGo()
	setState(heldAtom, ids)
	if (getState(writingAtom) !== undefined && ids.length !== 1)
		setState(writingAtom, undefined)
}

/** Put things on the canvas, in the group in hand, and take hold of them. */
function addItems(deed: string, added: readonly Item[]): void {
	const scope = getState(scopeAtom)
	editItems(deed, undefined, (items) =>
		changeList(items, scope, (list) => [...list, ...added]),
	)
	hold(added.map(({ id }) => id))
}

/** A box of a size in the middle of the menu, or as near a point as it goes. */
function boxAt(
	width: number,
	height: number,
	at?: { x: number; y: number },
): Box {
	const disc = getState(historyAtom).disc
	const room = disc === undefined ? 1280 : menuWidth(disc)
	const wide = Math.min(width, room)
	const high = Math.min(height, MENU_HEIGHT)
	const { on, step } = getState(gridAtom)
	const place = (middle: number, long: number, most: number): number => {
		const free = Math.min(Math.max(0, middle - long / 2), most - long)
		return on ? Math.round(free / step) * step : Math.round(free)
	}
	return {
		x: place(at?.x ?? room / 2, wide, room),
		y: place(at?.y ?? MENU_HEIGHT / 2, high, MENU_HEIGHT),
		width: wide,
		height: high,
	}
}

export function addWords(): void {
	const id = newId()
	addItems(`added words`, [
		{
			id,
			kind: `words`,
			name: `words`,
			words: `words`,
			box: boxAt(360, 60),
			size: 40,
			weight: `regular`,
			align: `left`,
			tone: `light`,
		},
	])
	setState(writingAtom, id)
}

export function addBlock(): void {
	addItems(`added a block`, [
		{
			id: newId(),
			kind: `block`,
			name: `block`,
			box: boxAt(400, 240),
			tone: `dark`,
			cover: 60,
		},
	])
}

/** A piece of a track, as it is chosen on the reel. */
export type Piece = { track: string; at: number; to?: number | undefined }

/**
 * Put a piece of a track on the menu. A picture of a scene is most often the
 * button for it, so it leads to the chapter it is from.
 */
export function placePiece(piece: Piece, at?: { x: number; y: number }): void {
	const { disc } = getState(historyAtom)
	const track = disc && trackNamed(disc as Disc, piece.track)
	if (track === undefined) return
	const aspect =
		getState(pressAtom)?.footage.find(({ id }) => id === track.footage)
			?.aspect ?? 16 / 9
	const chapter = Math.max(
		0,
		track.chapters.findLastIndex((each) => each.at <= piece.at + 1e-6),
	)
	const height = 180
	addItems(`placed ${track.name}`, [
		{
			id: newId(),
			kind: `footage`,
			name: chapter === 0 ? track.name : track.chapters[chapter]!.name,
			box: boxAt(Math.round((height * aspect) / 20) * 20, height, at),
			...piece,
			goal: { track: track.id, chapter },
		},
	])
}

/** Put it behind everything, as wide as the menu, where it leads nowhere. */
export function placeBackdrop(piece: Piece): void {
	const { disc } = getState(historyAtom)
	if (disc === undefined) return
	const id = newId()
	const box = { x: 0, y: 0, width: menuWidth(disc), height: MENU_HEIGHT }
	setState(scopeAtom, undefined)
	editItems(`placed a backdrop`, undefined, (items) => [
		{ id, kind: `footage`, name: `backdrop`, box, ...piece },
		...items,
	])
	hold([id])
}

const heldNames = (): string => {
	const held = getState(heldItemsSelector)
	return held.length === 1 ? held[0]!.name : `${held.length} things`
}

export function removeHeld(): void {
	const ids = getState(heldAtom)
	if (ids.length === 0) return
	editItems(`removed ${heldNames()}`, undefined, (items) =>
		removeItems(items, ids),
	)
	hold([])
	const { items = [] } = getState(menuInHandSelector) ?? {}
	const scope = getState(scopeAtom)
	if (scope !== undefined && findItem(items as Item[], scope) === undefined)
		setState(scopeAtom, undefined)
}

/** Another of each, a little to the side, so that it can be seen. */
export function copyHeld(): void {
	const held = getState(heldItemsSelector) as Item[]
	if (held.length === 0) return
	const by = getState(gridAtom).on ? getState(gridAtom).step : 24
	const shift = (item: Item): Item =>
		item.kind === `group`
			? { ...item, items: item.items.map(shift) }
			: {
					...item,
					box: { ...item.box, x: item.box.x + by, y: item.box.y + by },
				}
	addItems(
		`copied ${heldNames()}`,
		held.map((item) => shift(copyItem(item, newId))),
	)
}

export function groupHeld(): void {
	const ids = getState(heldAtom)
	const id = newId()
	editItems(`grouped ${heldNames()}`, undefined, (items) =>
		groupItems(items, ids, id),
	)
	const { items = [] } = getState(menuInHandSelector) ?? {}
	if (findItem(items as Item[], id) !== undefined) hold([id])
}

export function ungroupHeld(): void {
	const groups = (getState(heldItemsSelector) as Item[]).filter(
		(item) => item.kind === `group`,
	)
	if (groups.length === 0) return
	const freed = groups.flatMap((group) =>
		group.kind === `group` ? group.items.map(({ id }) => id) : [],
	)
	editItems(`ungrouped ${heldNames()}`, undefined, (items) =>
		ungroupItems(
			items,
			groups.map(({ id }) => id),
		),
	)
	hold(freed)
}

export function stackHeld(way: -1 | 1): void {
	const ids = getState(heldAtom)
	editItems(
		`${way === 1 ? `raised` : `lowered`} ${heldNames()}`,
		undefined,
		(items) => stackItems(items, ids, way),
	)
}

/** Go into a group, or start writing words: what a second press does. */
export function enterHeld(): void {
	const [item] = getState(heldItemsSelector) as Item[]
	if (item === undefined) return
	if (item.kind === `group`) {
		setState(scopeAtom, item.id)
		hold(item.items.slice(-1).map(({ id }) => id))
	} else if (item.kind === `words`) {
		letGo()
		setState(writingAtom, item.id)
	}
}

/** One step back out: from writing, from what is in hand, from a group. */
export function stepOut(parent: string | undefined): void {
	const scope = getState(scopeAtom)
	if (getState(writingAtom) !== undefined) setState(writingAtom, undefined)
	else if (scope !== undefined) {
		setState(scopeAtom, parent)
		hold([scope])
	} else hold([])
}

// The tracks

export function editTrack(
	track: Pick<Track, `id`>,
	deed: string,
	grip: string | undefined,
	change: (track: Track) => Track,
): void {
	edit(deed, grip === undefined ? undefined : `${track.id}/${grip}`, (disc) => {
		const was = trackNamed(disc, track.id)
		if (was === undefined) return disc
		const now = change(was)
		const tracks = disc.tracks.map((each) => (each === was ? now : each))
		if (now.chapters === was.chapters) return { ...disc, tracks }
		const menus = disc.menus.map((menu) => ({
			...menu,
			items: followChapters(menu.items, was, now),
		}))
		return { ...disc, tracks, menus }
	})
}

export function addTrack(footage: Footage): void {
	const name = footage.name.replace(/\.[^.]+$/, ``).replace(/[_.]+/g, ` `)
	const track: Track = {
		id: newId(),
		name,
		footage: footage.id,
		from: 0,
		to: Math.floor(footage.seconds * 10) / 10,
		chapters: [{ id: newId(), name: `start`, at: 0 }],
		cues: [],
		then: `menu`,
	}
	edit(`added ${name}`, undefined, (disc) => ({
		...disc,
		tracks: [...disc.tracks, track],
	}))
	showTrack(track)
}

export function removeTrack({ id, name }: Pick<Track, `id` | `name`>): void {
	edit(`removed ${name}`, undefined, (disc) => ({
		...disc,
		tracks: disc.tracks.filter((track) => track.id !== id),
	}))
}

export function showTrack({ from, id }: Pick<Track, `from` | `id`>): void {
	letGo()
	setState(rollingAtom, false)
	setState(trackAtom, id)
	setState(momentAtom, from)
	setState(cueAtom, undefined)
}

/** What the canvas has for the menu that is on it: its buttons, counted. */
export function buttonCount(menu: Menu): number {
	return buttonsOf(menu.items).length
}
