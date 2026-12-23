import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { FrameColumn } from "../kit/FrameColumn.tsx"
import { MOVE, useRecords } from "../../../src/desk/record-list.ts"
import type {
	FrameChoice,
	FrameCommand,
	FrameHint,
} from "../kit/TemplateFrame.tsx"
import { countOf, TemplateFrame, turning } from "../kit/TemplateFrame.tsx"
import { ViewFilters } from "../kit/ViewFilters.tsx"
import {
	letterList,
	markDone,
	openLetterSelector,
	postChoosingAtom,
	postFind,
	postHistoryAtom,
	postNoteAtom,
	postReplyAtom,
	postViews,
	putOff,
	redo,
	resetPost,
	showView,
	throwOut,
	toggleStar,
	toggleUnread,
	undo,
	unreadSelector,
	WHEN,
} from "./post-state.ts"
import { PostLetter } from "./PostLetter.tsx"
import { PostList } from "./PostList.tsx"
import { PostPerson } from "./PostPerson.tsx"

/**
 * The columns of the letter that is open, and of who it is from. They read
 * for themselves which one that is, so that going from one to the next is no
 * news to the list beside them.
 */
function PostRecord(): SpaElement {
	const getOpened = useGetter(openLetterSelector)
	// They are given the letter itself. If they looked it up as they drew, they
	// would look once more as they closed, when there is none.
	const letterColumn = (): SpaElement | null => {
		const letter = getOpened()
		return letter === undefined ? null : (
			<FrameColumn label="Letter" need={2} front weight={3}>
				<PostLetter letter={letter} />
			</FrameColumn>
		)
	}
	const writerColumn = (): SpaElement | null => {
		const letter = getOpened()
		return letter === undefined ? null : (
			<FrameColumn label="From" need={3} weight={1.4}>
				<PostPerson name={letter.from} />
			</FrameColumn>
		)
	}
	return (
		<>
			{letterColumn()}
			{writerColumn()}
		</>
	)
}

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

	const getView = useGetter(postViews.view)
	const letters = useRecords(letterList)
	const { getOpen } = letters
	const getUnread = useGetter(unreadSelector)
	const getChoosing = useGetter(postChoosingAtom)
	const getNote = useGetter(postNoteAtom)
	const getReply = useGetter(postReplyAtom)
	const setChoosing = useSetter(postChoosingAtom)
	const setReply = useSetter(postReplyAtom)
	const getHistory = useGetter(postHistoryAtom)

	const writing = (): string | false =>
		getReply() !== undefined && `an answer is being written`
	const commands = (): FrameCommand[] => [
		...letters.commands({ one: `letter`, place: `box` }),
		{
			id: `answer`,
			label: `answer`,
			group: `letter`,
			keys: [`r`],
			icon: `edit`,
			words: [`reply`, `write`],
			off: (getOpen() === undefined && `no letter is open`) || writing(),
			run: () => setReply(``),
		},
		{
			id: `done`,
			label: `done`,
			title: `done with it`,
			group: `letter`,
			keys: [`f`],
			icon: `check`,
			words: [`archive`, `mark`],
			off: writing(),
			run: markDone,
		},
		{
			id: `later`,
			label: `later`,
			title: `put it off`,
			group: `letter`,
			keys: [`b`],
			icon: `clock`,
			words: [`back`, `later`, `remind`, `snooze`],
			off: writing(),
			run: () => setChoosing(true),
		},
		{
			id: `throw-out`,
			label: `throw out`,
			title: `throw it out`,
			group: `letter`,
			role: `remove`,
			icon: `delete`,
			words: [`delete`, `trash`],
			off: writing(),
			run: throwOut,
		},
		{
			id: `star`,
			label: `star`,
			title: `star it`,
			group: `letter`,
			keys: [`g`],
			icon: `favorite`,
			words: [`flag`, `gold`],
			run: toggleStar,
		},
		{
			id: `unread`,
			label: `unread`,
			title: `mark it unread`,
			group: `letter`,
			keys: [`u`],
			icon: `mail`,
			run: toggleUnread,
		},
		{
			id: `undo`,
			label: `undo`,
			group: `box`,
			role: `undo`,
			icon: `undo`,
			off: getHistory().past.length === 0 && `nothing has been done`,
			run: undo,
		},
		{
			id: `redo`,
			label: `redo`,
			title: `do it again`,
			group: `box`,
			role: `redo`,
			icon: `redo`,
			words: [`redo`],
			off: getHistory().future.length === 0 && `nothing was undone`,
			run: redo,
		},
	]
	const hints = (): FrameHint[] =>
		getOpen() === undefined
			? [`find`, MOVE, `open`, `done`, `later`, turning(`turn`)]
			: [`answer`, `done`, `later`, `throw-out`, `undo`, `close`]
	const acts = (): string[] =>
		getOpen() === undefined ? [`find`, `undo`] : [`close`, `done`, `later`]

	const choice = (): FrameChoice | undefined =>
		getChoosing()
			? {
					label: `back in the box`,
					options: WHEN,
					onPick: putOff,
					onLeave: () => {
						setChoosing(false)
					},
				}
			: undefined

	return (
		<TemplateFrame
			title="post room"
			views={postViews.names}
			view={getView()}
			onView={showView}
			filters={<ViewFilters of={postViews} />}
			said={
				<>
					<span>{countOf(letters.getShown().length, `letter`)}</span>
					{getUnread()[getView()] > 0 ? (
						<span>{getUnread()[getView()]} unread</span>
					) : null}
					{getNote() === undefined ? null : <b>{getNote()}</b>}
				</>
			}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			find={postFind}
			choice={choice()}
		>
			<FrameColumn label="Letters" front={getOpen() === undefined} weight={2}>
				<PostList />
			</FrameColumn>
			<PostRecord />
		</TemplateFrame>
	)
}
