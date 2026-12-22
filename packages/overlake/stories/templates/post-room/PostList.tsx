import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { SigilMark } from "../../../src/SigilMark.tsx"
import { useRecords } from "../kit/record-list.ts"
import { rowEvents } from "../kit/row-events.ts"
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

/**
 * The letters, newest first, three lines each: who from and when, what
 * about, and how it begins. Unread is heavier and has the writer's seal in
 * full ink; a star is a small square of the accent, as a flag is on the
 * desk.
 */
export function PostList(): SpaElement {
	const { getShown, getCursor, getOpen } = useRecords(letterList)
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
