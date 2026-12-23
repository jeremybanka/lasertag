import type { BarAsk, BarCommand } from "./command-keys.ts"
import type { DeskStore } from "./desk-store.ts"
import { ATOM_IO } from "./desk-store.ts"

/** Words typed in the bar to find something by, and those that were kept. */
type FindState = { open: boolean; typing: string; kept: string }

const NOTHING: FindState = { open: false, typing: ``, kept: `` }

/** A line on the bar to find things by: see `findLine`. */
export type FindLine = ReturnType<typeof findLine>

/**
 * A line on the bar that narrows what is in view to some words: its state,
 * and the command that opens it, which is `/`. Give it to the frame, as
 * `find`, and the frame draws the line, has the command, and says on the bar
 * what was kept.
 *
 * `text` is what to narrow by: what is being typed while the line is open,
 * so the view follows it, and what was kept once it is not. Escape
 * goes back to what was kept.
 */
export function findLine(config: {
	key: string
	/** What the button says, and the word before the line: `find`. */
	label?: string
	/** The command in full: `find letters`. */
	title: string
	placeholder: string
	/** What the command is about, for the palette. */
	group: string
	/** More words to find the command by. */
	words?: readonly string[]
	/** The store it is in, if it is not atom.io's own. */
	store?: DeskStore | undefined
}) {
	const { key, label = `find`, title, placeholder, group } = config
	const { atom, resetState, selector, setState } = config.store ?? ATOM_IO
	const changed = new Set<() => void>()
	const stateAtom = atom<FindState>({ key: `${key}Find`, default: NOTHING })
	const textSelector = selector<string>({
		key: `${key}FindText`,
		get: ({ get }) => {
			const { open, typing, kept } = get(stateAtom)
			return open ? typing : kept
		},
	})
	const command: BarCommand = {
		id: label,
		label,
		title,
		group,
		keys: [`/`],
		icon: `search`,
		words: config.words,
		run: () => {
			setState(stateAtom, ({ kept }) => ({ open: true, typing: kept, kept }))
		},
	}
	return {
		state: stateAtom,
		text: textSelector,
		command,
		/** What the frame asks, while the line is open. */
		ask: ({ open, typing }: FindState): BarAsk | undefined =>
			open
				? {
						label,
						placeholder,
						value: typing,
						onInput: (now) => {
							setState(stateAtom, ({ kept }) => ({
								open: true,
								typing: now,
								kept,
							}))
						},
						onEnd: (keep) => {
							setState(stateAtom, ({ typing: typed, kept }) => ({
								...NOTHING,
								kept: keep ? typed.trim() : kept,
							}))
							for (const then of changed) then()
						},
					}
				: undefined,
		/** Hear that what is in view may be something else now. */
		onChange: (then: () => void): void => {
			changed.add(then)
		},
		/** Nothing typed, and nothing kept. */
		reset: (): void => {
			resetState(stateAtom)
		},
	}
}

/**
 * A test of whether something said has every one of the words typed, in
 * capitals or not.
 *
 * ```ts
 * const found = finder(get(issueFind.text))
 * return issues.filter((issue) => found(`${issue.id} ${issue.title}`))
 * ```
 */
export function finder(text: string): (said: string) => boolean {
	const words = text.toLowerCase().split(/\s+/).filter(Boolean)
	return (said) => {
		const lower = said.toLowerCase()
		return words.every((word) => lower.includes(word))
	}
}
