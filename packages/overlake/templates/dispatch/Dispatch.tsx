import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import type { BarAsk, BarChoice, BarCommand, BarHint } from "overlake/desk"
import {
	DeskFrame,
	FrameColumn,
	spokenCount,
	turning,
	useRecords,
} from "overlake/desk"

import { DispatchBoard } from "./DispatchBoard.tsx"
import { DispatchList } from "./DispatchList.tsx"
import { DispatchSheet } from "./DispatchSheet.tsx"
import type { Field } from "./state.ts"
import {
	addIssue,
	choicesSelector,
	choose,
	dispatchChoiceAtom,
	dispatchDeeds,
	dispatchFind,
	dispatchLayoutAtom,
	dispatchNewAtom,
	dispatchViews,
	dispatchWritingAtom,
	issueList,
	issuesAtom,
	offer,
	stepAcross,
} from "./state.ts"

const FIELD_SAID: Record<Field, string> = {
	status: `status`,
	priority: `priority`,
	who: `give to`,
}

/**
 * Dispatch: a team's issues, to sort, hand out and move along.
 *
 * This file is where to start. It has all that can be done, as one list of
 * commands, and the columns. `data.ts` says what an issue is, `state.ts` has
 * the issues and what is in view, and the README how to put in your own.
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
 * - z takes back what was last done, and with Shift does it again.
 */
export function Dispatch(): SpaElement {
	const issues = useRecords(issueList)
	const getIssues = useGetter(issuesAtom)
	const getLayout = useGetter(dispatchLayoutAtom)
	const setLayout = useSetter(dispatchLayoutAtom)
	const getChoice = useGetter(dispatchChoiceAtom)
	const setChoice = useSetter(dispatchChoiceAtom)
	const getNew = useGetter(dispatchNewAtom)
	const setNew = useSetter(dispatchNewAtom)
	const getWriting = useGetter(dispatchWritingAtom)
	const setWriting = useSetter(dispatchWritingAtom)
	const getChoices = useGetter(choicesSelector)

	const change = (
		field: Field,
		more: Pick<BarCommand, `icon` | `id` | `keys` | `title`>,
	): BarCommand => ({
		...more,
		label: more.id,
		group: `issue`,
		words: [FIELD_SAID[field], `set`],
		off:
			issues.getShown().length === 0 &&
			issues.getOpen() === undefined &&
			`there is no issue here`,
		run: () => offer(field),
	})
	const across = (way: `left` | `right`): Omit<BarCommand, `label`> => ({
		id: way,
		group: `board`,
		role: way,
		off: getLayout() === `list` && `the list has one column`,
		run: () => stepAcross(way === `left` ? -1 : 1),
	})
	const commands = (): BarCommand[] => [
		{
			id: `new`,
			label: `new`,
			title: `new issue`,
			group: `list`,
			keys: [`n`],
			icon: `add`,
			words: [`write`, `add`],
			run: () => setWriting(true),
		},
		...issues.commands(),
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
	const hints = (): BarHint[] =>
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
					turning(),
				]
	const acts = (): string[] => {
		if (issues.getPicked().length > 0) return [`status`, `priority`, `let-go`]
		if (issues.getOpen() !== undefined) return [`close`, `status`, `priority`]
		return [`find`, `new`, `undo`]
	}
	const ask = (): BarAsk | undefined => {
		if (!getWriting()) return undefined
		return {
			label: `new`,
			placeholder: `what is to be done`,
			value: getNew(),
			onInput: setNew,
			onEnd: (keep) => {
				setWriting(false)
				if (!keep) return
				const written = getNew().trim()
				setNew(``)
				if (written !== ``) addIssue(written)
			},
		}
	}
	const choice = (): BarChoice | undefined => {
		const offered = getChoice()
		if (offered === undefined) return undefined
		const { field, ids } = offered
		const only =
			ids.length === 1
				? getIssues().find((issue) => issue.id === ids[0])
				: undefined
		return {
			label: `${FIELD_SAID[field]}: ${only?.id ?? spokenCount(ids.length, `issue`)}`,
			options: getChoices()[field],
			current: only && (only[field] ?? `nobody`),
			onPick: choose,
			onLeave: () => {
				setChoice(undefined)
			},
		}
	}

	return (
		<DeskFrame
			title="dispatch"
			views={dispatchViews}
			find={dispatchFind}
			deeds={dispatchDeeds}
			said={<span>{issues.said()}</span>}
			picked={issues.getPicked().length}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			ask={ask()}
			choice={choice()}
		>
			<FrameColumn label="Issues" weight={3}>
				{getLayout() === `list` ? <DispatchList /> : <DispatchBoard />}
			</FrameColumn>
			<FrameColumn
				of={issueList}
				weight={2}
				heading={(issue) => issue.id.toLowerCase()}
				draw={(issue) => <DispatchSheet issue={issue} />}
			/>
		</DeskFrame>
	)
}
