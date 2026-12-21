import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameCommand, FrameHint } from "../kit/TemplateFrame.tsx"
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
	postFutureAtom,
	postOpenAtom,
	postPastAtom,
	postReplyAtom,
	postViewAtom,
	putOff,
	redo,
	resetPost,
	shownLettersSelector,
	stepCursor,
	throwOut,
	toggleStar,
	toggleUnread,
	showView,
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
 * - The keys that move go from letter to letter; Enter opens one.
 * - f finishes with it, b has it back later, x throws it out, g gives it a
 *   gold star, u marks it unread; z undoes the last of these, and with Shift
 *   does it again.
 * - r writes an answer in place; Ctrl and Enter sends it.
 */
export function PostRoom(props: { open?: boolean }): SpaElement {
	resetPost(props.open)

	const getView = useGetter(postViewAtom)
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
	const getPast = useGetter(postPastAtom)
	const getFuture = useGetter(postFutureAtom)

	const opened = () => getLetters().find((letter) => letter.id === getOpen())
	const find = (): void => {
		setFind((now) => ({ ...now, open: true, typing: now.kept }))
	}

	const writing = (): string | undefined =>
		getReply() === undefined ? undefined : `an answer is being written`
	const shut = (): string | undefined =>
		getOpen() === undefined ? `no letter is open` : undefined
	const commands = (): FrameCommand[] => [
		{
			id: `find`,
			name: `find letters`,
			brief: `find`,
			group: `box`,
			keys: [`/`],
			icon: `search`,
			run: find,
		},
		{
			id: `next`,
			name: `next letter`,
			group: `box`,
			role: `down`,
			run: () => stepCursor(1),
		},
		{
			id: `previous`,
			name: `letter before`,
			group: `box`,
			role: `up`,
			run: () => stepCursor(-1),
		},
		{
			id: `open`,
			name: `open the letter`,
			brief: `open`,
			group: `letter`,
			keys: [`Enter`],
			off: getOpen() === undefined ? undefined : `it is open`,
			run: () => openLetter(getState(postCursorAtom).id),
		},
		{
			id: `close`,
			name: `back to the box`,
			brief: `close`,
			group: `letter`,
			keys: [`Escape`],
			icon: `back`,
			off: shut(),
			run: () => openLetter(undefined),
		},
		{
			id: `answer`,
			name: `answer`,
			group: `letter`,
			keys: [`r`],
			icon: `edit`,
			words: [`reply`, `write`],
			off: shut() ?? writing(),
			run: () => setState(postReplyAtom, ``),
		},
		{
			id: `done`,
			name: `done with it`,
			brief: `done`,
			group: `letter`,
			keys: [`f`],
			icon: `check`,
			words: [`archive`, `mark`],
			off: writing(),
			run: markDone,
		},
		{
			id: `later`,
			name: `put it off`,
			brief: `later`,
			group: `letter`,
			keys: [`b`],
			icon: `clock`,
			words: [`back`, `later`, `remind`, `snooze`],
			off: writing(),
			run: () => setState(postChoosingAtom, true),
		},
		{
			id: `throw-out`,
			name: `throw it out`,
			brief: `throw out`,
			group: `letter`,
			role: `remove`,
			keys: [`#`],
			icon: `delete`,
			words: [`delete`, `trash`],
			off: writing(),
			run: throwOut,
		},
		{
			id: `star`,
			name: `star it`,
			brief: `star`,
			group: `letter`,
			keys: [`g`],
			icon: `favorite`,
			words: [`flag`, `gold`],
			run: toggleStar,
		},
		{
			id: `unread`,
			name: `mark it unread`,
			brief: `unread`,
			group: `letter`,
			keys: [`u`],
			icon: `mail`,
			run: toggleUnread,
		},
		{
			id: `undo`,
			name: `undo`,
			group: `box`,
			role: `undo`,
			icon: `undo`,
			off: getPast().length === 0 ? `nothing has been done` : undefined,
			run: undo,
		},
		{
			id: `redo`,
			name: `do it again`,
			brief: `redo`,
			group: `box`,
			role: `redo`,
			icon: `redo`,
			words: [`redo`],
			off: getFuture().length === 0 ? `nothing was undone` : undefined,
			run: redo,
		},
	]
	const hints = (): FrameHint[] =>
		getOpen() === undefined
			? [
					`find`,
					{ of: [`previous`, `next`], say: `move` },
					`open`,
					`done`,
					`later`,
					{ of: [`frame:view-before`, `frame:view-next`], say: `turn` },
				]
			: [`answer`, `done`, `later`, `throw-out`, `undo`, `close`]
	const acts = (): string[] =>
		getOpen() === undefined ? [`find`, `undo`] : [`close`, `done`, `later`]

	return (
		<TemplateFrame
			title="post room"
			views={[...VIEWS]}
			view={getView()}
			onView={(view) => {
				showView(view as View)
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
			commands={commands()}
			hints={hints()}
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
