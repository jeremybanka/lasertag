import type { WriterToolkit } from "atom.io"
import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
import { recordList } from "../../../src/desk/record-list.ts"
import { savedViews } from "../kit/saved-views.ts"
import type { Letter } from "./post-data.ts"
import { makeLetters } from "./post-data.ts"

/**
 * The split box: what is from people who matter first, the rest after, and
 * then what was put off and what is done with. A letter is in only one of
 * them, so turning to another closes the one that is open.
 */
export const postViews = savedViews({
	key: `post`,
	views: { important: {}, other: {}, later: {}, done: {} },
	facets: {
		read: [`any`, `unread`, `read`],
		star: [`any`, `starred`],
	},
	onChange: () => {
		letterList.keep()
	},
})
export type View = (typeof postViews.names)[number]

export const postFind = findLine({
	key: `post`,
	title: `find letters`,
	placeholder: `a name, or words from a letter`,
	group: `box`,
	onEnd: () => {
		letterList.keep()
	},
})

export const WHEN = [
	`later today`,
	`tomorrow`,
	`next week`,
	`on reply`,
] as const

export const lettersAtom = atom<Letter[]>({ key: `letters`, default: [] })
/** A remind-me being chosen, over the bar. */
export const postChoosingAtom = atom<boolean>({
	key: `postChoosing`,
	default: false,
})

/** An answer being written to the open letter. */
export const postReplyAtom = atom<string | undefined>({
	key: `postReply`,
	default: undefined,
})

/** What was last done, said on the bar until the next thing, and undone by z. */
export const postNoteAtom = atom<string | undefined>({
	key: `postNote`,
	default: undefined,
})
/**
 * The box as it was before each thing done to it, and after each undone.
 *
 * It is not an atom.io timeline, because a timeline records every change to
 * an atom. Opening a letter marks it read, and that is not something a person
 * did and would undo.
 */
type PostHistory = { past: Box[]; future: Box[] }
type Box = readonly Letter[]
export const postHistoryAtom = atom<PostHistory>({
	key: `postHistory`,
	default: { past: [], future: [] },
})
/** How many things can be undone. */
const REMEMBERED = 50

/** Keep the box as it is, to come back to: what was undone is then gone. */
function remember({ get, set }: WriterToolkit): void {
	const letters = get(lettersAtom)
	set(postHistoryAtom, ({ past }) => ({
		past: [...past, letters].slice(-REMEMBERED),
		future: [],
	}))
}
/** Change one letter of the box, and leave the others as they are. */
function change(
	{ set }: WriterToolkit,
	id: string | undefined,
	to: (letter: Letter) => Partial<Letter>,
): void {
	set(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, ...to(letter) } : letter,
		),
	)
}

const shownLettersSelector = selector<Letter[]>({
	key: `shownLetters`,
	get: ({ get }) => {
		const view = get(postViews.view)
		const filters = get(postViews.filters)
		const found = finder(get(postFind.text))
		return get(lettersAtom).filter((letter) => {
			if (view === `important` && (letter.place !== `box` || !letter.important))
				return false
			if (view === `other` && (letter.place !== `box` || letter.important))
				return false
			if (view === `later` && letter.place !== `later`) return false
			if (view === `done` && letter.place !== `done`) return false
			if (filters.read === `unread` && !letter.unread) return false
			if (filters.read === `read` && letter.unread) return false
			if (filters.star === `starred` && !letter.starred) return false
			return found(`${letter.from} ${letter.subject} ${letter.body.join(` `)}`)
		})
	},
})

/** Opening a letter reads it; and an answer is only to the one that is open. */
export const letterList = recordList<Letter>({
	key: `post`,
	shown: shownLettersSelector,
	onOpen: (tools, id) => {
		tools.set(postReplyAtom, undefined)
		if (id !== undefined) change(tools, id, () => ({ unread: false }))
	},
})

/** The letter that is open, which may have been narrowed out of view since. */
export const openLetterSelector = selector<Letter | undefined>({
	key: `openLetter`,
	get: ({ get }) => {
		const id = get(letterList.opened)
		return get(lettersAtom).find((letter) => letter.id === id)
	},
})

/** How many are unread in each part of the box. */
export const unreadSelector = selector<Record<View, number>>({
	key: `unread`,
	get: ({ get }) => {
		const counts: Record<View, number> = {
			important: 0,
			other: 0,
			later: 0,
			done: 0,
		}
		for (const letter of get(lettersAtom)) {
			if (!letter.unread) continue
			if (letter.place === `box`)
				counts[letter.important ? `important` : `other`]++
			else if (letter.place === `later`) counts.later++
			else if (letter.place === `done`) counts.done++
		}
		return counts
	},
})

const resetPostTransaction = transaction<() => void>({
	key: `resetPost`,
	do: ({ reset, run, set }) => {
		set(lettersAtom, makeLetters())
		run(postViews.resetTransaction)()
		reset(postFind.state)
		reset(postChoosingAtom)
		reset(postReplyAtom)
		reset(postNoteAtom)
		reset(postHistoryAtom)
	},
})
export function resetPost(open = false): void {
	runTransaction(resetPostTransaction)()
	letterList.reset()
	if (open) letterList.open(getState(letterList.cursor).id)
}

/** Show a part of the box, with nothing open. */
export function showView(view: View): void {
	letterList.open(undefined)
	postViews.show(view)
}

/** The letter to do something to: the open one, or else the cursor's. */
function current(get: WriterToolkit[`get`]): string | undefined {
	return get(letterList.opened) ?? get(letterList.cursor).id
}

/**
 * Move the cursor's letter (or the open one) somewhere, and go on to the
 * next: the box is worked through from the top, one letter after another.
 */
const moveTransaction = transaction<
	(
		id: string,
		to: (letter: Letter) => Partial<Letter>,
		said: string,
		next: string | undefined,
	) => void
>({
	key: `move`,
	do: (tools, id, to, said, next) => {
		const { run, set } = tools
		remember(tools)
		change(tools, id, to)
		set(postNoteAtom, said)
		set(postReplyAtom, undefined)
		if (next === undefined) run(letterList.openTransaction)(undefined)
		run(letterList.putTransaction)(next)
	},
})
function move(to: (letter: Letter) => Partial<Letter>, said: string): void {
	const id = current(getState)
	if (id === undefined) return
	const shown = getState(shownLettersSelector)
	const at = shown.findIndex((letter) => letter.id === id)
	const next = shown[at + 1] ?? shown[at - 1]
	runTransaction(moveTransaction)(id, to, said, next?.id)
}

export function markDone(): void {
	move(({ place }) => ({ place: place === `done` ? `box` : `done` }), `done`)
}

export function throwOut(): void {
	move(() => ({ place: `out` }), `thrown out`)
}

export function putOff(when: string): void {
	setState(postChoosingAtom, false)
	move(() => ({ place: `later`, back: when }), `back ${when}`)
}

/** Send the answer being written: the letter it answers is then done with. */
export function send(): void {
	const reply = getState(postReplyAtom)
	if (reply === undefined || reply.trim() === ``) return
	move(() => ({ place: `done` }), `sent`)
}

/** Turn a mark on the letter on, or off. */
const markTransaction = transaction<(mark: `starred` | `unread`) => void>({
	key: `mark`,
	do: (tools, mark) => {
		remember(tools)
		change(tools, current(tools.get), (letter) => ({ [mark]: !letter[mark] }))
	},
})
export function toggleStar(): void {
	runTransaction(markTransaction)(`starred`)
}
export function toggleUnread(): void {
	runTransaction(markTransaction)(`unread`)
}

/** Take back what was last done. */
const undoTransaction = transaction<() => void>({
	key: `undo`,
	do: ({ get, set }) => {
		const { past, future } = get(postHistoryAtom)
		const before = past.at(-1)
		if (before === undefined) return
		set(postHistoryAtom, {
			past: past.slice(0, -1),
			future: [...future, get(lettersAtom)],
		})
		set(lettersAtom, [...before])
		set(postNoteAtom, `undone`)
	},
})
export function undo(): void {
	runTransaction(undoTransaction)()
}

/** Do again what was last taken back. */
const redoTransaction = transaction<() => void>({
	key: `redo`,
	do: ({ get, set }) => {
		const { past, future } = get(postHistoryAtom)
		const after = future.at(-1)
		if (after === undefined) return
		set(postHistoryAtom, {
			past: [...past, get(lettersAtom)],
			future: future.slice(0, -1),
		})
		set(lettersAtom, [...after])
		set(postNoteAtom, `done again`)
	},
})
export function redo(): void {
	runTransaction(redoTransaction)()
}
