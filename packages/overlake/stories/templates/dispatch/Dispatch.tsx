import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type {
	FrameAsk,
	FrameCommand,
	FrameHint,
} from "../kit/TemplateFrame.tsx"
import { TemplateFrame } from "../kit/TemplateFrame.tsx"
import { DispatchBoard } from "./DispatchBoard.tsx"
import { DispatchDetail } from "./DispatchDetail.tsx"
import { DispatchList } from "./DispatchList.tsx"
import type { Field } from "./dispatch-state.ts"
import {
	addIssue,
	CHOICES,
	choose,
	clearFilters,
	dispatchChoiceAtom,
	dispatchCursorAtom,
	dispatchFindAtom,
	dispatchLayoutAtom,
	dispatchNewAtom,
	dispatchOpenAtom,
	dispatchSelectionAtom,
	dispatchViewAtom,
	FACET_NAMES,
	FACETS,
	issuesAtom,
	moveCursor,
	offer,
	resetDispatch,
	setFacet,
	shownIssuesSelector,
	toggleSelected,
	VIEW_NAMES,
	viewFiltersSelector,
} from "./dispatch-state.ts"

const FIELD_SAID: Record<Field, string> = {
	status: `status`,
	priority: `priority`,
	who: `give to`,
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
 * - j and k (or the arrows) move the cursor; on the board h and l go
 *   across. Enter opens the cursor's issue beside the list.
 * - x selects it; a finger held on a row, or Shift with a press, does too.
 * - s, p and a change the status, the priority and whose it is, of what is
 *   selected or else the cursor's issue; a number picks from what is offered.
 * - b turns the list into a board and back; q and e turn the views.
 * - / finds an issue by its words; n writes a new one.
 */
export function Dispatch(props: { layout?: `board` | `list` }): SpaElement {
	resetDispatch()
	if (props.layout !== undefined) setState(dispatchLayoutAtom, props.layout)

	const getView = useGetter(dispatchViewAtom)
	const setView = useSetter(dispatchViewAtom)
	const getFilters = useGetter(viewFiltersSelector)
	const getShown = useGetter(shownIssuesSelector)
	const getIssues = useGetter(issuesAtom)
	const getLayout = useGetter(dispatchLayoutAtom)
	const setLayout = useSetter(dispatchLayoutAtom)
	const getSelection = useGetter(dispatchSelectionAtom)
	const setSelection = useSetter(dispatchSelectionAtom)
	const getOpen = useGetter(dispatchOpenAtom)
	const setOpen = useSetter(dispatchOpenAtom)
	const getChoice = useGetter(dispatchChoiceAtom)
	const getFind = useGetter(dispatchFindAtom)
	const setFind = useSetter(dispatchFindAtom)
	const getNew = useGetter(dispatchNewAtom)
	const setNew = useSetter(dispatchNewAtom)

	const opened = () => getIssues().find((issue) => issue.id === getOpen())
	const flip = (): void => {
		setLayout((now) => (now === `list` ? `board` : `list`))
	}
	const find = (): void => {
		setFind((now) => ({ ...now, open: true, typing: now.kept }))
	}
	const write = (): void => {
		setNew(``)
	}

	const cursor = (): string | undefined => getState(dispatchCursorAtom).id
	const none = (): string | undefined =>
		getShown().length === 0 ? `there is no issue here` : undefined
	const change = (
		field: Field,
		id: string,
		name: string,
		key: string,
		icon: FrameCommand[`icon`],
	): FrameCommand => ({
		id,
		name,
		group: `issue`,
		keys: [key],
		icon,
		words: [FIELD_SAID[field], `set`],
		off: none(),
		run: () => offer(field),
	})
	const commands = (): FrameCommand[] => [
		{
			id: `find`,
			name: `find issues`,
			brief: `find`,
			group: `list`,
			keys: [`/`],
			icon: `search`,
			run: find,
		},
		{
			id: `new`,
			name: `new issue`,
			brief: `new`,
			group: `list`,
			keys: [`n`],
			icon: `add`,
			words: [`write`, `add`],
			run: write,
		},
		{
			id: `down`,
			name: `next issue`,
			group: `list`,
			keys: [`j`, `ArrowDown`],
			run: () => moveCursor(`down`),
		},
		{
			id: `up`,
			name: `issue before`,
			group: `list`,
			keys: [`k`, `ArrowUp`],
			run: () => moveCursor(`up`),
		},
		{
			id: `left`,
			name: `column before`,
			group: `board`,
			keys: [`h`, `ArrowLeft`],
			off: getLayout() === `board` ? undefined : `the list has one column`,
			run: () => moveCursor(`left`),
		},
		{
			id: `right`,
			name: `next column`,
			group: `board`,
			keys: [`l`, `ArrowRight`],
			off: getLayout() === `board` ? undefined : `the list has one column`,
			run: () => moveCursor(`right`),
		},
		{
			id: `select`,
			name: `select it`,
			brief: `select`,
			group: `issue`,
			keys: [`x`],
			off: none(),
			run: () => {
				const id = cursor()
				if (id !== undefined) toggleSelected(id)
			},
		},
		{
			id: `open`,
			name: `open the issue`,
			brief: `open`,
			group: `issue`,
			keys: [`Enter`],
			off: none(),
			run: () => {
				const id = cursor()
				if (id !== undefined) setOpen(id)
			},
		},
		{
			id: `close`,
			name: `back to the list`,
			brief: `close`,
			group: `issue`,
			keys: [`Escape`],
			icon: `back`,
			off: getOpen() === undefined ? `no issue is open` : undefined,
			run: () => setOpen(undefined),
		},
		{
			id: `let-go`,
			name: `let go`,
			group: `issue`,
			keys: [`Escape`],
			icon: `close`,
			words: [`deselect`, `unselect`],
			off: getSelection().length === 0 ? `nothing is selected` : undefined,
			run: () => setSelection([]),
		},
		change(`status`, `status`, `change the status`, `s`, `check`),
		change(`priority`, `priority`, `change the priority`, `p`, `favorite`),
		change(`who`, `give`, `give it to someone`, `a`, `people`),
		{
			id: `layout`,
			name: getLayout() === `list` ? `show a board` : `show a list`,
			brief: getLayout() === `list` ? `board` : `list`,
			group: `list`,
			keys: [`b`],
			icon: getLayout() === `list` ? `overview` : `list`,
			words: [`board`, `list`, `layout`],
			run: flip,
		},
	]
	const hints = (): FrameHint[] =>
		getSelection().length > 0
			? [
					{ of: [`status`], say: `status` },
					{ of: [`priority`], say: `priority` },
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
					{ of: [`frame:view-before`, `frame:view-next`], say: `view` },
				]
	const acts = (): string[] => {
		if (getSelection().length > 0) return [`status`, `priority`, `let-go`]
		if (getOpen() !== undefined) return [`close`, `status`, `priority`]
		return [`find`, `new`, `layout`]
	}
	const ask = (): FrameAsk | undefined => {
		if (getNew() !== undefined) {
			return {
				label: `new`,
				placeholder: `what is to be done`,
				value: getNew() ?? ``,
				onInput: setNew,
				onEnd: (keep) => {
					const title = (getState(dispatchNewAtom) ?? ``).trim()
					setNew(undefined)
					if (keep && title !== ``) addIssue(title)
				},
			}
		}
		if (getFind().open) {
			return {
				label: `find`,
				placeholder: `words, or an issue's number`,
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
		}
		return undefined
	}
	const said = (): SpaElement => (
		<>
			<b>{getView()}</b>
			<span>
				{getShown().length === 1 ? `1 issue` : `${getShown().length} issues`}
			</span>
			{getSelection().length > 0 ? (
				<b>{getSelection().length} selected</b>
			) : null}
			{getFind().kept === `` ? null : <span>“{getFind().kept}”</span>}
		</>
	)

	return (
		<TemplateFrame
			title="dispatch"
			views={VIEW_NAMES}
			view={getView()}
			onView={setView}
			filters={
				<FilterLine
					facets={FACET_NAMES.map((name) => ({
						name,
						value: getFilters()[name],
						options: [...FACETS[name]],
						onChoose: (option) => {
							setFacet(name, option)
						},
					}))}
					onClear={clearFilters}
				/>
			}
			said={said()}
			count={getSelection().length}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			ask={ask()}
			choice={
				getChoice() === undefined
					? undefined
					: {
							label:
								getChoice()!.ids.length === 1
									? `${FIELD_SAID[getChoice()!.field]}: ${getChoice()!.ids[0]}`
									: `${FIELD_SAID[getChoice()!.field]}: ${getChoice()!.ids.length} issues`,
							options: CHOICES[getChoice()!.field],
							current: (() => {
								const choice = getChoice()!
								if (choice.ids.length !== 1) return undefined
								const issue = getIssues().find(
									(each) => each.id === choice.ids[0],
								)
								if (issue === undefined) return undefined
								return choice.field === `who`
									? (issue.who ?? `nobody`)
									: issue[choice.field]
							})(),
							onPick: choose,
							onLeave: () => {
								setState(dispatchChoiceAtom, undefined)
							},
						}
			}
		>
			<FrameColumn label="Issues" front={getOpen() === undefined} weight={3}>
				{getLayout() === `list` ? <DispatchList /> : <DispatchBoard />}
			</FrameColumn>
			{opened() === undefined ? null : (
				<FrameColumn
					label="Issue"
					need={2}
					front
					weight={2}
					heading={opened()?.id.toLowerCase()}
				>
					<DispatchDetail issue={opened()!} onChange={offer} />
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
