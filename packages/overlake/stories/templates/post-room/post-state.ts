import { atom, getState, selector, setState } from "atom.io"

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

export const lettersAtom = atom<Letter[]>({ key: `postLetters`, default: [] })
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
/** The box as it was before each thing done to it, and after each undone. */
export const postPastAtom = atom<(readonly Letter[])[]>({
	key: `postPast`,
	default: [],
})
export const postFutureAtom = atom<(readonly Letter[])[]>({
	key: `postFuture`,
	default: [],
})

/** Keep the box as it is, to come back to: what was undone is then gone. */
function remember(): void {
	const letters = getState(lettersAtom)
	setState(postPastAtom, (past) => [...past, letters])
	setState(postFutureAtom, [])
}

const shownLettersSelector = selector<Letter[]>({
	key: `postShown`,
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
	onOpen: (id) => {
		setState(postReplyAtom, undefined)
		if (id !== undefined) markRead(id)
	},
})

/** How many are unread in each part of the box. */
export const unreadSelector = selector<Record<View, number>>({
	key: `postUnread`,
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

export function resetPost(open = false): void {
	const letters = makeLetters()
	setState(lettersAtom, letters)
	postViews.reset()
	postFind.reset()
	setState(postChoosingAtom, false)
	setState(postReplyAtom, undefined)
	setState(postNoteAtom, undefined)
	setState(postPastAtom, [])
	setState(postFutureAtom, [])
	letterList.reset()
	if (open) letterList.open(getState(letterList.cursor).id)
}

function markRead(id: string): void {
	setState(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, unread: false } : letter,
		),
	)
}

/** Show a part of the box, with nothing open. */
export function showView(view: View): void {
	postViews.show(view)
	letterList.open(undefined)
}

/** The letter to do something to: the open one, or else the cursor's. */
function current(): string | undefined {
	return getState(letterList.opened) ?? getState(letterList.cursor).id
}

/**
 * Move the cursor's letter (or the open one) somewhere, and go on to the
 * next: the box is worked through from the top, one letter after another.
 */
function move(change: (letter: Letter) => Letter, said: string): void {
	const id = current()
	if (id === undefined) return
	const shown = getState(shownLettersSelector)
	const at = shown.findIndex((letter) => letter.id === id)
	const next = shown[at + 1] ?? shown[at - 1]
	remember()
	setState(lettersAtom, (letters) =>
		letters.map((letter) => (letter.id === id ? change(letter) : letter)),
	)
	setState(postNoteAtom, said)
	setState(postReplyAtom, undefined)
	if (next === undefined) letterList.open(undefined)
	letterList.put(next?.id)
}

export function markDone(): void {
	move(
		(letter) => ({
			...letter,
			place: letter.place === `done` ? `box` : `done`,
		}),
		`done`,
	)
}

export function throwOut(): void {
	move((letter) => ({ ...letter, place: `out` }), `thrown out`)
}

export function putOff(when: string): void {
	setState(postChoosingAtom, false)
	move((letter) => ({ ...letter, place: `later`, back: when }), `back ${when}`)
}

export function toggleStar(): void {
	const id = current()
	remember()
	setState(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, starred: !letter.starred } : letter,
		),
	)
}

export function toggleUnread(): void {
	const id = current()
	remember()
	setState(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, unread: !letter.unread } : letter,
		),
	)
}

/** Send the answer being written: the letter it answers is then done with. */
export function send(): void {
	const reply = getState(postReplyAtom)
	if (reply === undefined || reply.trim() === ``) return
	move((letter) => ({ ...letter, place: `done` }), `sent`)
}

/** Take back what was last done. */
export function undo(): void {
	const before = getState(postPastAtom).at(-1)
	if (before === undefined) return
	const now = getState(lettersAtom)
	setState(postPastAtom, (past) => past.slice(0, -1))
	setState(postFutureAtom, (future) => [...future, now])
	setState(lettersAtom, [...before])
	setState(postNoteAtom, `undone`)
}

/** Do again what was last taken back. */
export function redo(): void {
	const after = getState(postFutureAtom).at(-1)
	if (after === undefined) return
	const now = getState(lettersAtom)
	setState(postFutureAtom, (future) => future.slice(0, -1))
	setState(postPastAtom, (past) => [...past, now])
	setState(lettersAtom, [...after])
	setState(postNoteAtom, `done again`)
}
