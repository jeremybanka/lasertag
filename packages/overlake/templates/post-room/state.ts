import type { WriterToolkit } from "atom.io"
import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"
import {
	deedLog,
	finder,
	findLine,
	passing,
	recordList,
	savedViews,
} from "overlake/desk"

import type { Letter, Writer } from "./data.ts"

// The records. Put your own in these: see the README.

export const lettersAtom = atom<Letter[]>({ key: `letters`, default: [] })

/** Who writes, and what is known of them. */
export const writersAtom = atom<Writer[]>({ key: `writers`, default: [] })

// What is in view

/**
 * The split box: what is from people who matter first, the rest after, and
 * then what was put off and what is done with.
 */
export const postViews = savedViews({
	key: `post`,
	views: { important: {}, other: {}, later: {}, done: {} },
	facets: {
		read: [`any`, `unread`, `read`],
		star: [`any`, `starred`],
	},
})
export type View = (typeof postViews.names)[number]
// A letter is in only one of them, so turning to another closes it.
postViews.onTurn(() => {
	letterList.open(undefined)
})

export const postFind = findLine({
	key: `post`,
	title: `find letters`,
	placeholder: `a name, or words from a letter`,
	group: `box`,
})

/** The view a letter is in, or none if it was thrown out. */
function viewOf({ place, important }: Letter): View | undefined {
	switch (place) {
		case `box`:
			return important ? `important` : `other`
		case `later`:
		case `done`:
			return place
		case `out`:
			return undefined
	}
}

const shownLettersSelector = selector<Letter[]>({
	key: `shownLetters`,
	get: ({ get }) => {
		const view = get(postViews.view)
		const found = finder(get(postFind.text))
		const passes = passing<Letter>(get(postViews.filters), {
			read: (letter, read) => letter.unread === (read === `unread`),
			star: (letter) => letter.starred,
		})
		return get(lettersAtom).filter(
			(letter) =>
				viewOf(letter) === view &&
				passes(letter) &&
				found(`${letter.from} ${letter.subject} ${letter.body.join(` `)}`),
		)
	},
})

/** Whether the view has no letters at all, and not only none that match. */
export const viewEmptySelector = selector<boolean>({
	key: `viewEmpty`,
	get: ({ get }) => {
		const view = get(postViews.view)
		return !get(lettersAtom).some((letter) => viewOf(letter) === view)
	},
})

/** The list of them. Opening a letter reads it. */
export const letterList = recordList<Letter>({
	key: `post`,
	one: `letter`,
	place: `box`,
	records: lettersAtom,
	shown: shownLettersSelector,
	narrowedBy: [postViews, postFind],
	onOpen: (tools, id) => {
		// An answer is only to the one that was open, and waits there.
		tools.set(postWritingAtom, false)
		if (id !== undefined) change(tools, id, () => ({ unread: false }))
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
			const view = viewOf(letter)
			if (view !== undefined) counts[view]++
		}
		return counts
	},
})

// What can be done

/** A remind-me being chosen, over the bar. */
export const postChoosingAtom = atom<boolean>({
	key: `postChoosing`,
	default: false,
})

/** Whether an answer is being written to the open letter. */
export const postWritingAtom = atom<boolean>({
	key: `postWriting`,
	default: false,
})
/** Answers that were begun and not sent, by the id of the letter they are to. */
export type Draft = { id: string; to: string; text: string }
export const postDraftsAtom = atom<Draft[]>({ key: `postDrafts`, default: [] })

/** What has been done to the box. Sending is undone with the answer kept. */
export const postDeeds = deedLog({
	key: `post`,
	group: `box`,
	of: [lettersAtom, postDraftsAtom],
})

/** Write some of an answer: it is kept until it is sent, or is empty. */
export function write({ id, from }: Letter, text: string): void {
	setState(postDraftsAtom, (drafts) => {
		const others = drafts.filter((draft) => draft.id !== id)
		return text === `` ? others : [...others, { id, to: from, text }]
	})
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
		sent: boolean,
	) => void
>({
	key: `move`,
	do: (tools, id, to, said, next, sent) => {
		const { run, set } = tools
		postDeeds.done(tools, said, () => {
			change(tools, id, to)
			if (sent)
				set(postDraftsAtom, (drafts) =>
					drafts.filter((draft) => draft.id !== id),
				)
		})
		set(postWritingAtom, false)
		if (next === undefined) run(letterList.openTransaction)(undefined)
		run(letterList.putTransaction)(next)
	},
})
function move(
	to: (letter: Letter) => Partial<Letter>,
	said: string,
	sent = false,
): void {
	const id = current(getState)
	if (id === undefined) return
	const shown = getState(shownLettersSelector)
	const at = shown.findIndex((letter) => letter.id === id)
	const next = shown[at + 1] ?? shown[at - 1]
	runTransaction(moveTransaction)(id, to, said, next?.id, sent)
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

/** Send the answer that was written: the letter it answers is then done with. */
export function send(): void {
	const id = current(getState)
	const draft = getState(postDraftsAtom).find((each) => each.id === id)
	if (draft === undefined || draft.text.trim() === ``) return
	move(() => ({ place: `done` }), `sent`, true)
}

const MARK_SAID = {
	starred: [`starred`, `star off`],
	unread: [`marked unread`, `marked read`],
} as const
/** Turn a mark on the letter on, or off. */
const markTransaction = transaction<(mark: `starred` | `unread`) => void>({
	key: `mark`,
	do: (tools, mark) => {
		const id = current(tools.get)
		const letter = tools.get(lettersAtom).find((each) => each.id === id)
		if (letter === undefined) return
		postDeeds.done(tools, MARK_SAID[mark][letter[mark] ? 1 : 0], () => {
			change(tools, id, () => ({ [mark]: !letter[mark] }))
		})
	},
})
export function toggleStar(): void {
	runTransaction(markTransaction)(`starred`)
}
export function toggleUnread(): void {
	runTransaction(markTransaction)(`unread`)
}
