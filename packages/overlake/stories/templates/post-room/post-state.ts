import { atom, getState, selector, setState } from "atom.io"

import type { Letter } from "./post-data.ts"
import { makeLetters } from "./post-data.ts"

/**
 * The split box: what is from people who matter first, the rest after, and
 * then what was put off and what is done with.
 */
export const VIEWS = [`important`, `other`, `later`, `done`] as const
export type View = (typeof VIEWS)[number]

export const FACETS = {
	read: [`any`, `unread`, `read`],
	star: [`any`, `starred`],
} as const

export const WHEN = [
	`later today`,
	`tomorrow`,
	`next week`,
	`when they answer`,
] as const

export const lettersAtom = atom<Letter[]>({ key: `postLetters`, default: [] })
export const postViewAtom = atom<View>({
	key: `postView`,
	default: `important`,
})
export const postFiltersAtom = atom<{ read: string; star: string }>({
	key: `postFilters`,
	default: { read: `any`, star: `any` },
})
export const postFindAtom = atom<{
	open: boolean
	typing: string
	kept: string
}>({
	key: `postFind`,
	default: { open: false, typing: ``, kept: `` },
})
export const postCursorAtom = atom<{
	id: string | undefined
	by: `keys` | `pointer`
}>({
	key: `postCursor`,
	default: { id: undefined, by: `keys` },
})
export const postOpenAtom = atom<string | undefined>({
	key: `postOpen`,
	default: undefined,
})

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

export const shownLettersSelector = selector<Letter[]>({
	key: `postShown`,
	get: ({ get }) => {
		const view = get(postViewAtom)
		const filters = get(postFiltersAtom)
		const find = get(postFindAtom)
		const words = (find.open ? find.typing : find.kept)
			.toLowerCase()
			.split(/\s+/)
			.filter(Boolean)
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
			const said =
				`${letter.from} ${letter.subject} ${letter.body.join(` `)}`.toLowerCase()
			return words.every((word) => said.includes(word))
		})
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
	setState(postViewAtom, `important`)
	setState(postFiltersAtom, { read: `any`, star: `any` })
	setState(postFindAtom, { open: false, typing: ``, kept: `` })
	setState(postChoosingAtom, false)
	setState(postReplyAtom, undefined)
	setState(postNoteAtom, undefined)
	setState(postPastAtom, [])
	setState(postFutureAtom, [])
	const first = getState(shownLettersSelector)[0]?.id
	setState(postCursorAtom, { id: first, by: `keys` })
	setState(postOpenAtom, open ? first : undefined)
	if (open && first !== undefined) markRead(first)
}

function markRead(id: string): void {
	setState(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, unread: false } : letter,
		),
	)
}

/** Open a letter, which reads it; or close the one that is open. */
export function openLetter(id: string | undefined): void {
	setState(postReplyAtom, undefined)
	setState(postOpenAtom, id)
	if (id !== undefined) {
		setState(postCursorAtom, { id, by: `keys` })
		markRead(id)
	}
}

export function stepCursor(step: number): void {
	const shown = getState(shownLettersSelector)
	if (shown.length === 0) return
	const at = shown.findIndex(
		(letter) => letter.id === getState(postCursorAtom).id,
	)
	const next =
		shown[Math.max(0, Math.min(shown.length - 1, (at === -1 ? 0 : at) + step))]
	if (next === undefined) return
	if (getState(postOpenAtom) !== undefined) openLetter(next.id)
	else setState(postCursorAtom, { id: next.id, by: `keys` })
}

/** Show a part of the box, from its first letter, with nothing open. */
export function showView(view: View): void {
	setState(postViewAtom, view)
	setState(postOpenAtom, undefined)
	setState(postCursorAtom, {
		id: getState(shownLettersSelector)[0]?.id,
		by: `keys`,
	})
}

/**
 * Move the cursor's letter (or the open one) somewhere, and go on to the
 * next: the box is worked through from the top, one letter after another.
 */
function move(change: (letter: Letter) => Letter, said: string): void {
	const id = getState(postOpenAtom) ?? getState(postCursorAtom).id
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
	const wasOpen = getState(postOpenAtom) !== undefined
	if (next === undefined || next.id === id) {
		setState(postOpenAtom, undefined)
		setState(postCursorAtom, { id: undefined, by: `keys` })
	} else if (wasOpen) {
		openLetter(next.id)
	} else {
		setState(postCursorAtom, { id: next.id, by: `keys` })
	}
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
	const id = getState(postOpenAtom) ?? getState(postCursorAtom).id
	remember()
	setState(lettersAtom, (letters) =>
		letters.map((letter) =>
			letter.id === id ? { ...letter, starred: !letter.starred } : letter,
		),
	)
}

export function toggleUnread(): void {
	const id = getState(postCursorAtom).id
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
