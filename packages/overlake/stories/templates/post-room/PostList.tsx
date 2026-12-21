import type { SpaElement } from "@atom.io/spa"
import { onCommit, useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { SigilMark } from "../../../src/SigilMark.tsx"
import { agoOf } from "./post-data.ts"
import {
	openLetter,
	postCursorAtom,
	postOpenAtom,
	postViewAtom,
	shownLettersSelector,
} from "./post-state.ts"
import css from "./PostList.module.css"

/** What to say where a part of the box is empty. */
const EMPTY: Record<string, string> = {
	important: `Nothing left. Everything from the people who matter is dealt with.`,
	other: `Nothing else.`,
	later: `Nothing put off.`,
	done: `Nothing done yet.`,
}

/**
 * The letters, newest first, three lines each: who from and when, what
 * about, and how it begins. Unread is heavier and has the writer's seal in
 * full ink; a star is a small square of the accent, as a flag is on the
 * desk.
 */
export function PostList(): SpaElement {
	const getShown = useGetter(shownLettersSelector)
	const getCursor = useGetter(postCursorAtom)
	const getOpen = useGetter(postOpenAtom)
	const getView = useGetter(postViewAtom)
	let list: HTMLElement | null = null
	onCommit(getCursor, (cursor) => {
		if (cursor.by !== `keys` || cursor.id === undefined) return
		list
			?.querySelector(`[data-id="${cursor.id}"]`)
			?.scrollIntoView({ block: `nearest` })
	})
	const idOf = (event: Event): string | undefined =>
		event.target instanceof Element
			? event.target.closest<HTMLElement>(`[data-id]`)?.dataset[`id`]
			: undefined
	return (
		<post-list class={css.class}>
			<ol
				role="listbox"
				aria-label="Letters"
				ref={(element) => {
					list = element
				}}
				onPointerMove={(event) => {
					const id = idOf(event)
					if (id !== undefined && id !== getCursor().id) {
						setState(postCursorAtom, { id, by: `pointer` })
					}
				}}
				onClick={(event) => {
					const id = idOf(event)
					if (id !== undefined) openLetter(getOpen() === id ? undefined : id)
				}}
			>
				{getShown().map((letter) => (
					<li
						key={letter.id}
						role="option"
						aria-selected={getOpen() === letter.id}
						data-id={letter.id}
						data-cursor={getCursor().id === letter.id ? `` : undefined}
						data-unread={letter.unread ? `` : undefined}
						data-starred={letter.starred ? `` : undefined}
					>
						<post-seal>
							<SigilMark
								name={letter.from}
								look="ink"
								width="100%"
								strength={0.65}
							/>
						</post-seal>
						<strong>{letter.from}</strong>
						<time>{letter.back ?? agoOf(letter.ago)}</time>
						<span>{letter.subject}</span>
						<small>{letter.body[0]}</small>
					</li>
				))}
			</ol>
			{getShown().length === 0 ? <p>{EMPTY[getView()]}</p> : null}
		</post-list>
	)
}
