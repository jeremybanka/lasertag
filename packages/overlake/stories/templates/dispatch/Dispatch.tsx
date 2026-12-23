import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FrameColumn } from "../kit/FrameColumn.tsx"
import { useRecords } from "../../../src/desk/record-list.ts"
import type {
	FrameAsk,
	FrameChoice,
	FrameCommand,
	FrameHint,
} from "../kit/TemplateFrame.tsx"
import { countOf, TemplateFrame, turning } from "../kit/TemplateFrame.tsx"
import { ViewFilters } from "../kit/ViewFilters.tsx"
import { DispatchBoard } from "./DispatchBoard.tsx"
import { DispatchDetail } from "./DispatchDetail.tsx"
import { DispatchList } from "./DispatchList.tsx"
import type { Field } from "./dispatch-state.ts"
import {
	addIssue,
	CHOICES,
	choose,
	dispatchChoiceAtom,
	dispatchLayoutAtom,
	dispatchNewAtom,
	dispatchViews,
	issueFind,
	issueList,
	issuesAtom,
	moveCursor,
	offer,
	openIssueSelector,
	resetDispatch,
} from "./dispatch-state.ts"

const FIELD_SAID: Record<Field, string> = {
	status: `status`,
	priority: `priority`,
	who: `give to`,
}

/**
 * The column of the issue that is open. It reads for itself which one that
 * is, so that going from one to the next is no news to the list beside it.
 */
function DispatchRecord(): SpaElement {
	const getOpened = useGetter(openIssueSelector)
	// It is given the issue itself. If it looked it up as it drew, it would look
	// once more as it closed, when there is none.
	const record = (): SpaElement | null => {
		const issue = getOpened()
		return issue === undefined ? null : (
			<FrameColumn
				label="Issue"
				need={2}
				front
				weight={2}
				heading={issue.id.toLowerCase()}
			>
				<DispatchDetail issue={issue} />
			</FrameColumn>
		)
	}
	return <>{record()}</>
}

/**
 * Dispatch: a team's issues, to sort, hand out and move along.
 *
 * Based on the tasks example of shadcn/ui (a table of issues with a status,
 * a priority and a kind, narrowed by faceted filters), with the behavior of
 * Linear as its documentation describes it: saved views, a list grouped by
 * status or the same issues as a board, one key for each change, and the
 * changes made to many issues at once. Drawn in Overlake: the views are a
 * pivot's headers, the filters a line of words, an issue opens in a column
 * beside the list, and a change is chosen over the bar, near the thumb.
 *
 * - The keys that move go from issue to issue, and across the board. Enter
 *   opens the cursor's issue beside the list.
 * - v picks it; a finger held on a row, or Shift with a press, does too.
 * - t is its status, r its rank and g who it is given to, of what is picked,
 *   or else the open issue or the cursor's; a number picks from what is
 *   offered.
 * - b turns the list into a board and back.
 * - / finds an issue by its words; n writes a new one.
 */
export function Dispatch(props: { layout?: `board` | `list` }): SpaElement {
	resetDispatch(props.layout)

	const getView = useGetter(dispatchViews.view)
	const issues = useRecords(issueList)
	const getIssues = useGetter(issuesAtom)
	const getLayout = useGetter(dispatchLayoutAtom)
	const setLayout = useSetter(dispatchLayoutAtom)
	const getChoice = useGetter(dispatchChoiceAtom)
	const setChoice = useSetter(dispatchChoiceAtom)
	const getNew = useGetter(dispatchNewAtom)
	const setNew = useSetter(dispatchNewAtom)

	const getOpened = useGetter(openIssueSelector)
	const change = (
		field: Field,
		more: Pick<FrameCommand, `icon` | `id` | `keys` | `title`>,
	): FrameCommand => ({
		...more,
		label: more.id,
		group: `issue`,
		words: [FIELD_SAID[field], `set`],
		off:
			issues.getShown().length === 0 &&
			getOpened() === undefined &&
			`there is no issue here`,
		run: () => offer(field),
	})
	const across = (way: `left` | `right`): Omit<FrameCommand, `label`> => ({
		id: way,
		group: `board`,
		role: way,
		off: getLayout() === `list` && `the list has one column`,
		run: () => moveCursor(way),
	})
	const commands = (): FrameCommand[] => [
		{
			id: `new`,
			label: `new`,
			title: `new issue`,
			group: `list`,
			keys: [`n`],
			icon: `add`,
			words: [`write`, `add`],
			run: () => setNew(``),
		},
		...issues.commands({ one: `issue`, place: `list`, picks: true }),
		{ ...across(`left`), label: `column before` },
		{ ...across(`right`), label: `next column` },
		change(`status`, {
			id: `status`,
			title: `change the status`,
			keys: [`t`],
			icon: `check`,
		}),
		change(`priority`, {
			id: `priority`,
			title: `change the priority`,
			keys: [`r`],
			icon: `favorite`,
		}),
		change(`who`, {
			id: `give`,
			title: `give it to someone`,
			keys: [`g`],
			icon: `people`,
		}),
		{
			id: `layout`,
			label: getLayout() === `list` ? `board` : `list`,
			title: getLayout() === `list` ? `show a board` : `show a list`,
			group: `list`,
			keys: [`b`],
			icon: getLayout() === `list` ? `overview` : `list`,
			words: [`board`, `list`, `layout`],
			run: () => setLayout((now) => (now === `list` ? `board` : `list`)),
		},
	]
	const hints = (): FrameHint[] =>
		issues.getPicked().length > 0
			? [
					`status`,
					`priority`,
					{ of: [`give`], say: `give to` },
					`select`,
					`let-go`,
				]
			: [
					`find`,
					`new`,
					`select`,
					{ of: [`status`, `priority`, `give`], say: `change` },
					`layout`,
					turning(`view`),
				]
	const acts = (): string[] => {
		if (issues.getPicked().length > 0) return [`status`, `priority`, `let-go`]
		if (issues.getOpen() !== undefined) return [`close`, `status`, `priority`]
		return [`find`, `new`, `layout`]
	}
	const ask = (): FrameAsk | undefined => {
		const title = getNew()
		if (title === undefined) return undefined
		return {
			label: `new`,
			placeholder: `what is to be done`,
			value: title,
			onInput: setNew,
			onEnd: (keep) => {
				const written = (getNew() ?? ``).trim()
				setNew(undefined)
				if (keep && written !== ``) addIssue(written)
			},
		}
	}
	const choice = (): FrameChoice | undefined => {
		const offered = getChoice()
		if (offered === undefined) return undefined
		const { field, ids } = offered
		const only =
			ids.length === 1
				? getIssues().find((issue) => issue.id === ids[0])
				: undefined
		return {
			label: `${FIELD_SAID[field]}: ${only?.id ?? countOf(ids.length, `issue`)}`,
			options: CHOICES[field],
			current: only && (only[field] ?? `nobody`),
			onPick: choose,
			onLeave: () => {
				setChoice(undefined)
			},
		}
	}

	return (
		<TemplateFrame
			title="dispatch"
			views={dispatchViews.names}
			view={getView()}
			onView={dispatchViews.show}
			filters={<ViewFilters of={dispatchViews} />}
			said={<span>{countOf(issues.getShown().length, `issue`)}</span>}
			count={issues.getPicked().length}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			find={issueFind}
			ask={ask()}
			choice={choice()}
		>
			<FrameColumn
				label="Issues"
				front={issues.getOpen() === undefined}
				weight={3}
			>
				{getLayout() === `list` ? <DispatchList /> : <DispatchBoard />}
			</FrameColumn>
			<DispatchRecord />
		</TemplateFrame>
	)
}
