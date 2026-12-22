import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { SigilMark } from "../../../src/SigilMark.tsx"
import { drawRows, useRecords, useRow } from "../../../src/desk/record-list.ts"
import { rowEvents } from "../kit/row-events.ts"
import type { Letter } from "./post-data.ts"
import { agoOf } from "./post-data.ts"
import type { View } from "./post-state.ts"
import { letterList, postViews } from "./post-state.ts"
import css from "./PostList.module.css"

/** What to say where a part of the box is empty. */
const EMPTY: Record<View, string> = {
	important: `Nothing left. Everything from the people who matter is dealt with.`,
	other: `Nothing else.`,
	later: `Nothing put off.`,
	done: `Nothing done yet.`,
}

/** One letter of the list. */
function PostRow(props: { letter: Letter }): SpaElement {
	const { isCursor, isOpen } = useRow(letterList, props.letter.id)
	return (
		<li
			role="option"
			aria-selected={isOpen()}
			data-id={props.letter.id}
			data-cursor={isCursor() ? `` : undefined}
			data-unread={props.letter.unread ? `` : undefined}
			data-starred={props.letter.starred ? `` : undefined}
		>
			<post-seal>
				<SigilMark
					name={props.letter.from}
					look="ink"
					width="100%"
					strength={0.65}
				/>
			</post-seal>
			<strong>{props.letter.from}</strong>
			<time>{props.letter.back ?? agoOf(props.letter.ago)}</time>
			<span>{props.letter.subject}</span>
			<small>{props.letter.body[0]}</small>
		</li>
	)
}

const draw = drawRows(PostRow, (letter: Letter) => ({ letter }))

/**
 * The letters, newest first, three lines each: who from and when, what
 * about, and how it begins. Unread is heavier and has the writer's seal in
 * full ink; a star is a small square of the accent, as a flag is on the
 * desk.
 */
export function PostList(): SpaElement {
	const { getShown } = useRecords(letterList)
	const getView = useGetter(postViews.view)
	const rows = rowEvents(letterList)
	return (
		<post-list class={css.class}>
			<ol
				role="listbox"
				aria-label="Letters"
				ref={rows.attach}
				onPointerMove={rows.onPointerMove}
				onClick={rows.onClick}
			>
				{getShown().map(draw)}
			</ol>
			{getShown().length === 0 ? <p>{EMPTY[getView()]}</p> : null}
		</post-list>
	)
}
