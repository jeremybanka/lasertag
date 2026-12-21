import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { keyOf, turn } from "../../../src/foundations/index.ts"
import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameAct, FrameAsk, FrameKey } from "../kit/TemplateFrame.tsx"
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
	turnView,
	VIEW_NAMES,
	viewFiltersSelector,
} from "./dispatch-state.ts"

const FIELD_KEYS: Record<string, Field> = {
	s: `status`,
	p: `priority`,
	a: `who`,
}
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

	const keys = (): FrameKey[] => {
		if (getSelection().length > 0) {
			return [
				[`s`, `status`],
				[`p`, `priority`],
				[`a`, `give to`],
				[`x`, `select`],
				[`esc`, `let go`],
			]
		}
		return [
			[`/`, `find`],
			[`n`, `new`],
			[`x`, `select`],
			[`s p a`, `change`],
			[`b`, getLayout() === `list` ? `board` : `list`],
			[`q e`, `view`],
		]
	}
	const acts = (): FrameAct[] => {
		const change: FrameAct[] = [
			{ icon: `check`, label: `status`, run: () => offer(`status`) },
			{ icon: `favorite`, label: `priority`, run: () => offer(`priority`) },
			{ icon: `people`, label: `give to`, run: () => offer(`who`) },
		]
		if (getSelection().length > 0) {
			return [
				...change,
				{ icon: `close`, label: `let go`, run: () => setSelection([]) },
			]
		}
		if (getOpen() !== undefined) {
			return [
				{
					icon: `back`,
					label: `back to the list`,
					run: () => setOpen(undefined),
				},
				...change,
			]
		}
		return [
			{ icon: `search`, label: `find`, run: find },
			{ icon: `add`, label: `new issue`, run: write },
			{
				icon: getLayout() === `list` ? `overview` : `list`,
				label: getLayout() === `list` ? `board` : `list`,
				run: flip,
			},
		]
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
			keys={keys()}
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
			onKey={(event) => {
				const key = keyOf(event)
				if (key === undefined) return
				const page = turn(key, `desk`)
				const cursor = getState(dispatchCursorAtom).id
				const field = FIELD_KEYS[key]
				if (key === `/`) find()
				else if (key === `n`) write()
				else if (key === `j` || key === `ArrowDown`) moveCursor(`down`)
				else if (key === `k` || key === `ArrowUp`) moveCursor(`up`)
				else if (key === `h` || key === `ArrowLeft`) moveCursor(`left`)
				else if (key === `l` || key === `ArrowRight`) moveCursor(`right`)
				else if (key === `x` && cursor !== undefined) toggleSelected(cursor)
				else if (key === `Enter` && cursor !== undefined) setOpen(cursor)
				else if (key === `Escape`) {
					if (getOpen() !== undefined) setOpen(undefined)
					else setSelection([])
				} else if (field !== undefined) offer(field)
				else if (key === `b`) flip()
				else if (page !== undefined) turnView(page)
				else return
				event.preventDefault()
			}}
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
