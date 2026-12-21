import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { keyOf, lookup } from "../../../src/foundations/index.ts"
import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameAct, FrameKey } from "../kit/TemplateFrame.tsx"
import { TemplateFrame } from "../kit/TemplateFrame.tsx"
import type { View } from "./post-state.ts"
import {
	FACETS,
	lettersAtom,
	markDone,
	openLetter,
	postChoosingAtom,
	postCursorAtom,
	postFiltersAtom,
	postFindAtom,
	postNoteAtom,
	postOpenAtom,
	postReplyAtom,
	postViewAtom,
	putOff,
	resetPost,
	shownLettersSelector,
	stepCursor,
	throwOut,
	toggleStar,
	toggleUnread,
	turnView,
	undo,
	unreadSelector,
	VIEWS,
	WHEN,
} from "./post-state.ts"
import { PostLetter } from "./PostLetter.tsx"
import { PostList } from "./PostList.tsx"
import { PostPerson } from "./PostPerson.tsx"

/**
 * Post room: a box of letters, to work through from the top until there is
 * nothing left.
 *
 * Based on shadcn/ui's mail example (a list of letters beside the open one,
 * with what can be done to it over it), with the behavior of Superhuman: a
 * box split into what is from people who matter and the rest, one key for
 * each thing done to a letter, the next letter opening by itself when one
 * is done with, letters put off until later, and an undo. Drawn in
 * Overlake: the parts of the box are a pivot's headers, as the mail of
 * Windows Phone had them, the letter is a page of reading type, and who it
 * is from takes a third column where there is room for it.
 *
 * - j and k (or the arrows) go from letter to letter; Enter opens one.
 * - e is done with it, h puts it off, # throws it out, s stars it, u marks
 *   it unread; z undoes the last of these.
 * - r writes an answer in place; Ctrl and Enter sends it.
 * - [ and ] turn the parts of the box: e is for done, here.
 */
export function PostRoom(props: { open?: boolean }): SpaElement {
	resetPost(props.open)

	const getView = useGetter(postViewAtom)
	const setView = useSetter(postViewAtom)
	const getFilters = useGetter(postFiltersAtom)
	const setFilters = useSetter(postFiltersAtom)
	const getFind = useGetter(postFindAtom)
	const setFind = useSetter(postFindAtom)
	const getOpen = useGetter(postOpenAtom)
	const getLetters = useGetter(lettersAtom)
	const getShown = useGetter(shownLettersSelector)
	const getUnread = useGetter(unreadSelector)
	const getChoosing = useGetter(postChoosingAtom)
	const getNote = useGetter(postNoteAtom)
	const getReply = useGetter(postReplyAtom)

	const opened = () => getLetters().find((letter) => letter.id === getOpen())
	const find = (): void => {
		setFind((now) => ({ ...now, open: true, typing: now.kept }))
	}

	const keys = (): FrameKey[] =>
		getOpen() === undefined
			? [
					[`/`, `find`],
					[`j k`, `move`],
					[`↵`, `open`],
					[`e`, `done`],
					[`h`, `later`],
					[`[ ]`, `turn`],
				]
			: [
					[`r`, `answer`],
					[`e`, `done`],
					[`h`, `later`],
					[`#`, `throw out`],
					[`z`, `undo`],
					[`esc`, `close`],
				]
	const acts = (): FrameAct[] =>
		getOpen() === undefined
			? [
					{ icon: `search`, label: `find`, run: find },
					{ icon: `undo`, label: `undo`, run: undo },
				]
			: [
					{
						icon: `back`,
						label: `back to the box`,
						run: () => openLetter(undefined),
					},
					{ icon: `check`, label: `done`, run: markDone },
					{
						icon: `clock`,
						label: `later`,
						run: () => setState(postChoosingAtom, true),
					},
					{ icon: `delete`, label: `throw out`, run: throwOut },
				]

	return (
		<TemplateFrame
			title="post room"
			views={[...VIEWS]}
			view={getView()}
			onView={(view) => {
				setView(view as View)
				setState(postOpenAtom, undefined)
			}}
			filters={
				<FilterLine
					facets={[
						{
							name: `read`,
							value: getFilters().read,
							options: [...FACETS.read],
							onChoose: (read) => {
								setFilters((now) => ({ ...now, read }))
							},
						},
						{
							name: `star`,
							value: getFilters().star,
							options: [...FACETS.star],
							onChoose: (star) => {
								setFilters((now) => ({ ...now, star }))
							},
						},
					]}
					onClear={() => {
						setFilters({ read: `any`, star: `any` })
					}}
				/>
			}
			said={
				<>
					<b>{getView()}</b>
					<span>
						{getShown().length === 1
							? `1 letter`
							: `${getShown().length} letters`}
					</span>
					{getUnread()[getView()] > 0 ? (
						<span>{getUnread()[getView()]} unread</span>
					) : null}
					{getNote() === undefined ? null : <b>{getNote()}</b>}
				</>
			}
			keys={keys()}
			acts={acts()}
			ask={
				getFind().open
					? {
							label: `find`,
							placeholder: `a name, or words from a letter`,
							value: getFind().typing,
							onInput: (typing) => {
								setFind((now) => ({ ...now, typing }))
							},
							onEnd: (keep) => {
								setFind((now) => ({
									open: false,
									typing: ``,
									kept: keep ? now.typing.trim() : now.kept,
								}))
							},
						}
					: undefined
			}
			choice={
				getChoosing()
					? {
							label: `back in the box`,
							options: WHEN,
							onPick: putOff,
							onLeave: () => {
								setState(postChoosingAtom, false)
							},
						}
					: undefined
			}
			onKey={(event) => {
				if (getReply() !== undefined) return
				const key = keyOf(event)
				if (key === undefined) return
				const act = lookup(event, {
					"/": find,
					j: () => stepCursor(1),
					ArrowDown: () => stepCursor(1),
					k: () => stepCursor(-1),
					ArrowUp: () => stepCursor(-1),
					Enter: () => openLetter(getState(postCursorAtom).id),
					Escape: () => openLetter(undefined),
					e: markDone,
					h: () => setState(postChoosingAtom, true),
					"#": throwOut,
					"shift #": throwOut,
					s: toggleStar,
					u: toggleUnread,
					z: undo,
					r: () => {
						if (getState(postOpenAtom) !== undefined)
							setState(postReplyAtom, ``)
					},
					"[": () => turnView(-1),
					"]": () => turnView(1),
				})
				if (act === undefined) return
				act()
				event.preventDefault()
			}}
		>
			<FrameColumn label="Letters" front={getOpen() === undefined} weight={2}>
				<PostList />
			</FrameColumn>
			{opened() === undefined ? null : (
				<FrameColumn label="Letter" need={2} front weight={3}>
					<PostLetter letter={opened()!} />
				</FrameColumn>
			)}
			{opened() === undefined ? null : (
				<FrameColumn label="From" need={3} weight={1.4}>
					<PostPerson name={opened()?.from ?? ``} />
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
