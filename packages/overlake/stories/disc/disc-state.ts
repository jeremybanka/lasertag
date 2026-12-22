import type { ViewOf, WriterToolkit } from "atom.io"
import {
	atom,
	atomFamily,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import type { Cue, CueLook, Disc, Goal, Layer, Menu } from "./disc-data.ts"
import { chapterAt, SIGNAL_ARCHIVE } from "./disc-data.ts"
import type { Guide } from "./disc-grips.ts"

/*
 * Nothing here knows the size of the window. A layout that changes while
 * someone works, because they turned the tablet or pulled the window wider,
 * must not lose what they had hold of, so what they had hold of is state and
 * the layout is only CSS.
 */

/**
 * A step of the past: the disc as it was, and what was then done to it.
 *
 * This is not an atom.io timeline, because a timeline has a step for every
 * change. A drag is a hundred changes and one thing to undo, and each step
 * here has a name, which the presses are listed by.
 */
type Step = { disc: Disc; deed: string }
type History = {
	disc: Disc
	past: Step[]
	future: Step[]
	/** What the last edit was to. Edits to one thing run together into a step. */
	grip: string | undefined
}
export const historyAtom = atom<History>({
	key: `history`,
	default: { disc: SIGNAL_ARCHIVE, past: [], future: [], grip: undefined },
})
export const discSelector = selector<Disc>({
	key: `disc`,
	get: ({ get }) => get(historyAtom).disc,
})

/** What the picture shows while the disc is edited: a menu, or a moment. */
export type Showing = { menu: string } | { time: number }
export const showingAtom = atom<Showing>({
	key: `showing`,
	default: { menu: `main` },
})
/** The last moment looked at, so that going to a menu does not lose it. */
export const momentAtom = atom<number>({
	key: `moment`,
	default: SIGNAL_ARCHIVE.cues[0]?.from ?? SIGNAL_ARCHIVE.from,
})
export const layerAtom = atom<string>({ key: `layer`, default: `feature` })

/** The lines that what is in hand is level with, in each picture and timeline. */
export const guideAtoms = atomFamily<Guide[], string>({
	key: `guide`,
	default: [],
})
/** What is being written in each picture: a layer, or a subtitle. */
export const writingAtoms = atomFamily<string | undefined, string>({
	key: `writing`,
	default: undefined,
})

/**
 * The words come in two sides: what there is, and what is in hand. Each side
 * has one part open. Where there is room for only one side, `front` says
 * which. Both are kept whatever the room, so a window pulled narrow and wide
 * again comes back as it was.
 */
export type Side = `hand` | `what`
export const partsAtom = atom<{ front: Side; open: Record<string, string> }>({
	key: `parts`,
	default: { front: `what`, open: {} },
})

/** The disc in the player: a menu with one button lit, or the feature. */
export type Player = {
	playing: boolean
	menu: string | undefined
	lit: number
	time: number
	subtitles: boolean
}
const INSERTED: Player = {
	playing: false,
	menu: `main`,
	lit: 0,
	time: SIGNAL_ARCHIVE.from,
	subtitles: true,
}
export const playerAtom = atom<Player>({ key: `player`, default: INSERTED })

/** A disc that was pressed. Its id is worked out from what is on it. */
type Pressing = { id: string; deed: string; size: number }
type Press = {
	pressing: string | undefined
	/** The disc in the player, which is always the last one pressed. */
	disc: Disc
	done: Pressing[]
}

/** The same disc always has the same id, so undoing an edit brings it back. */
function discId(disc: Disc): string {
	let high = 0x811c9dc5
	let low = 0x01000193
	for (const letter of JSON.stringify(disc)) {
		high = Math.imul(high ^ letter.charCodeAt(0), 0x01000193)
		low = Math.imul(low ^ letter.charCodeAt(0), 0x85ebca6b)
	}
	return ((high >>> 0).toString(16) + (low >>> 0).toString(16))
		.padEnd(8, `0`)
		.slice(0, 6)
}

/** In megabytes: nearly all of it is the footage. */
function sizeOf(disc: Disc): number {
	const words = disc.cues.reduce((sum, cue) => sum + cue.words.length, 0)
	return (disc.to - disc.from) * 2.4 + (words * disc.look.size) / 5000
}

export const pressAtom = atom<Press>({
	key: `press`,
	default: {
		pressing: undefined,
		disc: SIGNAL_ARCHIVE,
		done: [
			{
				id: discId(SIGNAL_ARCHIVE),
				deed: `opened`,
				size: sizeOf(SIGNAL_ARCHIVE),
			},
		],
	},
})

/** How long the hands must rest before a disc is pressed, and how long it takes. */
const REST = 700
const PRESSING = 1900
let timer: ReturnType<typeof setTimeout> | undefined

/** Every edit presses a disc, a moment after the last of them. */
function press(deed: string): void {
	clearTimeout(timer)
	const { disc } = getState(historyAtom)
	const id = discId(disc)
	if (getState(pressAtom).done[0]?.id === id) {
		setState(pressAtom, (now) => ({ ...now, pressing: undefined }))
		return
	}
	setState(pressAtom, (now) => ({ ...now, pressing: id }))
	timer = setTimeout(() => {
		setState(pressAtom, ({ done }) => ({
			pressing: undefined,
			disc,
			done: [
				{ id, deed, size: sizeOf(disc) },
				...done.filter((each) => each.id !== id),
			].slice(0, 12),
		}))
	}, REST + PRESSING)
}

/**
 * Change the disc. `grip` says what is being changed, and while it stays the
 * same the changes are one step to undo: a drag, or a word being typed.
 */
function edit(deed: string, grip: string, change: (disc: Disc) => Disc): void {
	setState(historyAtom, (now) => ({
		disc: change(now.disc),
		past:
			now.grip === grip
				? now.past
				: [...now.past, { disc: now.disc, deed }].slice(-100),
		future: [],
		grip,
	}))
	press(deed)
}

const loosen = (now: ViewOf<History>): ViewOf<History> =>
	now.grip === undefined ? now : { ...now, grip: undefined }
/** Let go: whatever comes next is a step of its own. */
export function letGo(): void {
	setState(historyAtom, loosen)
}

export function undo(): void {
	const { past } = getState(historyAtom)
	const step = past.at(-1)
	if (step === undefined) return
	setState(historyAtom, (now) => ({
		disc: step.disc,
		past: now.past.slice(0, -1),
		future: [{ disc: now.disc, deed: step.deed }, ...now.future],
		grip: undefined,
	}))
	press(`undid ${step.deed}`)
}

export function redo(): void {
	const { future } = getState(historyAtom)
	const step = future[0]
	if (step === undefined) return
	setState(historyAtom, (now) => ({
		disc: step.disc,
		past: [...now.past, { disc: now.disc, deed: step.deed }],
		future: now.future.slice(1),
		grip: undefined,
	}))
	press(step.deed)
}

export function menuNamed(
	disc: Disc,
	id: string | undefined,
): Menu | undefined {
	return disc.menus.find((menu) => menu.id === id)
}

export function editLayer(
	menu: string,
	id: string,
	deed: string,
	change: Partial<Layer>,
): void {
	edit(deed, `${menu}/${id}/${Object.keys(change).join()}`, (disc) => ({
		...disc,
		menus: disc.menus.map((each) =>
			each.id === menu
				? {
						...each,
						layers: each.layers.map((layer) =>
							layer.id === id ? { ...layer, ...change } : layer,
						),
					}
				: each,
		),
	}))
}

export function editCue(id: string, deed: string, change: Partial<Cue>): void {
	edit(deed, `cue/${id}/${Object.keys(change).join()}`, (disc) => ({
		...disc,
		cues: disc.cues.map((cue) => (cue.id === id ? { ...cue, ...change } : cue)),
	}))
}

export function editChapter(index: number, at: number): void {
	edit(`moved a chapter`, `chapter/${index}`, (disc) => ({
		...disc,
		chapters: disc.chapters.map((each, place) =>
			place === index ? { ...each, at } : each,
		),
	}))
}

export function editLook(deed: string, change: Partial<CueLook>): void {
	edit(deed, `look/${Object.keys(change).join()}`, (disc) => ({
		...disc,
		look: { ...disc.look, ...change },
	}))
}

/** Go to a moment and keep hold: where a hand on the timeline goes. */
const followTransaction = transaction<(time: number) => void>({
	key: `follow`,
	do: ({ set }, time) => {
		set(showingAtom, { time })
		set(momentAtom, time)
	},
})
export function follow(time: number): void {
	runTransaction(followTransaction)(time)
}

/** Open a part of the words, and bring its side to the front. */
export function openPart(mode: string, side: Side, part: string): void {
	setState(partsAtom, ({ open }) => ({
		front: side,
		open: { ...open, [`${mode}/${side}`]: part },
	}))
}

/** Something was taken in hand in the picture, so its numbers come forward. */
function bringHand(
	set: WriterToolkit[`set`],
	mode: string,
	part: string,
): void {
	const side = `${mode}/hand`
	set(partsAtom, ({ open }) => {
		const now = open[side]
		return {
			front: `hand` as const,
			open: {
				...open,
				[side]: now === undefined || now === `discs` ? part : now,
			},
		}
	})
}

const takeLayerTransaction = transaction<(id: string) => void>({
	key: `takeLayer`,
	do: ({ get, set }, id) => {
		if (id !== get(layerAtom)) {
			set(historyAtom, loosen)
			set(layerAtom, id)
		}
		bringHand(set, `menu`, `layer`)
	},
})
export function takeLayer(id: string): void {
	runTransaction(takeLayerTransaction)(id)
}

export function takeCue(): void {
	bringHand(setState, `time`, `cue`)
}

/** Show a menu or a moment in the picture. A menu comes with a layer in hand. */
const showTransaction = transaction<(showing: Showing) => void>({
	key: `show`,
	do: ({ get, set }, showing) => {
		set(historyAtom, loosen)
		set(showingAtom, showing)
		if (`time` in showing) {
			set(momentAtom, showing.time)
			return
		}
		const layers = menuNamed(get(historyAtom).disc, showing.menu)?.layers ?? []
		if (layers.some(({ id }) => id === get(layerAtom))) return
		set(
			layerAtom,
			layers.find(({ kind }) => kind === `button`)?.id ?? layers[0]?.id ?? ``,
		)
	},
})
export function show(showing: Showing): void {
	runTransaction(showTransaction)(showing)
}

/** The buttons of the menu the player is on. */
function playerButtons(): Layer[] {
	const { menu } = getState(playerAtom)
	return (menuNamed(getState(pressAtom).disc, menu)?.layers ?? []).filter(
		({ kind }) => kind === `button`,
	)
}

function lead(goal: Goal | undefined): void {
	if (goal === undefined) return
	if (`menu` in goal) {
		setState(playerAtom, (now) => ({ ...now, menu: goal.menu, lit: 0 }))
		return
	}
	const time = getState(pressAtom).disc.chapters[goal.chapter]?.at ?? 0
	setState(playerAtom, (now) => ({ ...now, menu: undefined, time }))
}

/** The player's ok: follow the lit button. */
export function enter(): void {
	lead(playerButtons()[getState(playerAtom).lit]?.goal)
}

/** An arrow of the remote: the nearest button that way, as a player finds it. */
export function steer(dx: number, dy: number): void {
	const buttons = playerButtons()
	const from = buttons[getState(playerAtom).lit]
	if (from === undefined) return
	let best = -1
	let least = Infinity
	for (const [index, to] of buttons.entries()) {
		const x = to.x + to.width / 2 - from.x - from.width / 2
		const y = to.y + to.height / 2 - from.y - from.height / 2
		const along = x * dx + y * dy
		const aside = Math.abs(x * dy) + Math.abs(y * dx)
		const far = along + aside * 2
		if (along > 8 && far < least) {
			least = far
			best = index
		}
	}
	if (best >= 0) setState(playerAtom, (now) => ({ ...now, lit: best }))
}

export function skip(by: -1 | 1): void {
	const { disc } = getState(pressAtom)
	setState(playerAtom, (now) => {
		const next = chapterAt(disc, now.time) + by
		const at = disc.chapters[Math.max(0, next)]?.at
		return at === undefined ? now : { ...now, menu: undefined, time: at }
	})
}

export function toMenu(): void {
	setState(playerAtom, (now) => ({ ...now, menu: `main`, lit: 0 }))
}

/** Put the disc in, or take it out and go back to what was being edited. */
export function play(playing: boolean): void {
	setState(playerAtom, (now) => ({ ...INSERTED, ...now, playing }))
}

/** One clock runs the feature, however many windows look at it. */
let watching = 0
let clockwork: ReturnType<typeof setInterval> | undefined
export function watch(): () => void {
	watching++
	clockwork ??= setInterval(() => {
		const { playing, menu } = getState(playerAtom)
		if (!playing || menu !== undefined) return
		const { to } = getState(pressAtom).disc
		setState(playerAtom, (now) =>
			now.time + 0.1 >= to
				? { ...now, menu: `main`, lit: 0 }
				: { ...now, time: now.time + 0.1 },
		)
	}, 100)
	return () => {
		watching--
		if (watching > 0) return
		clearInterval(clockwork)
		clockwork = undefined
	}
}
