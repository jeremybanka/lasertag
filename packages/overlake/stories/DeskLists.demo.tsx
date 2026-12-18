import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { DeskFold } from "./desk/DeskFold.tsx"
import type { DeskAnswer } from "./desk/DeskMessage.tsx"
import { DeskMessage } from "./desk/DeskMessage.tsx"
import { formNumberAtoms, formTextAtoms } from "./desk/form-state.ts"
import { FormButton } from "./desk/FormButton.tsx"
import { FormChoice } from "./desk/FormChoice.tsx"
import { FormColumn } from "./desk/FormColumn.tsx"
import { FormNumber } from "./desk/FormNumber.tsx"
import { FormRow } from "./desk/FormRow.tsx"
import type { SheetKey } from "./desk/FormSheet.tsx"
import { FormSheet } from "./desk/FormSheet.tsx"
import { FormSwitch } from "./desk/FormSwitch.tsx"
import { JumpList } from "./desk/JumpList.tsx"
import { jumpListAtoms } from "./desk/list-state.ts"
import type { NetworkQuestion } from "./desk/network-state.ts"
import {
	closedStopsAtom,
	linesAt,
	NETWORK_LINES,
	networkNoteAtom,
	networkQuestionAtom,
	resetNetwork,
	stopGroups,
	stopsOn,
} from "./desk/network-state.ts"

const KEYS: SheetKey[] = [
	[`w s`, `move`],
	[`q e`, `group`],
	[`g`, `jump`],
	[`a d`, `fold`],
	[`x`, `close`],
	[`esc`, `out`],
]

/** Say what was done, on the row it was done to. */
function note(at: string, text: string): void {
	setState(networkNoteAtom, { at, text })
}

function ask(about: NetworkQuestion[`about`], stop = ``): void {
	setState(networkQuestionAtom, { open: true, about, stop })
}

function dismiss(): void {
	setState(networkQuestionAtom, (now) => ({ ...now, open: false }))
}

function changes(count: number): string {
	return count === 1 ? `1 change` : `${count} changes`
}

/** `x` on a stop: an open one is asked about, a closed one just reopens. */
function strike(stop: string): void {
	if (!getState(closedStopsAtom).includes(stop)) {
		ask(`close`, stop)
		return
	}
	setState(closedStopsAtom, (now) => now.filter((each) => each !== stop))
	note(stop, `reopened`)
}

function closeStop(): void {
	const { stop } = getState(networkQuestionAtom)
	setState(closedStopsAtom, (now) => [...now, stop])
	dismiss()
	note(stop, `closed`)
}

function publish(): void {
	const count = getState(closedStopsAtom).length
	setState(closedStopsAtom, [])
	dismiss()
	note(`pending`, `published ${changes(count)}`)
}

function discard(): void {
	const count = getState(closedStopsAtom).length
	setState(closedStopsAtom, [])
	dismiss()
	note(`pending`, `discarded ${changes(count)}`)
}

function caption(question: NetworkQuestion, count: number): string {
	switch (question.about) {
		case `close`:
			return `Close ${question.stop}?`
		case `publish`:
			return `Publish ${changes(count)}?`
		case `discard`:
			return `Discard ${changes(count)}?`
		case `nothing`:
			return `Nothing has changed`
	}
}

function message(question: NetworkQuestion): string {
	switch (question.about) {
		case `close`: {
			const lines = linesAt(question.stop)
			const calling = lines.length === 1 ? `line runs` : `lines run`
			return `The ${lines.join(` and `)} ${calling} through without calling. Nothing is published until you say.`
		}
		case `publish`:
			return `Riders see them at once.`
		case `discard`:
			return `Every closed stop opens again.`
		case `nothing`:
			return `No stop has been closed, so there is nothing to publish or discard.`
	}
}

function answers(question: NetworkQuestion): DeskAnswer[] {
	switch (question.about) {
		case `close`:
			return [
				{ label: `keep it`, means: `cancel`, onClick: dismiss },
				{ label: `close it`, means: `confirm`, onClick: closeStop },
			]
		case `publish`:
			return [
				{ label: `not yet`, means: `cancel`, onClick: dismiss },
				{ label: `publish`, means: `confirm`, onClick: publish },
			]
		case `discard`:
			return [
				{ label: `keep`, means: `cancel`, onClick: dismiss },
				{ label: `discard`, means: `confirm`, onClick: discard },
			]
		case `nothing`:
			return [{ label: `ok`, means: `confirm`, onClick: dismiss }]
	}
}

/** One line of the network: a fold with its settings filed under it. */
function LineFold(props: { line: string; open?: boolean }): SpaElement {
	const getEvery = useGetter(formNumberAtoms, `${props.line}-every`)
	const setEvery = useSetter(formNumberAtoms, `${props.line}-every`)
	const getRuns = useGetter(formTextAtoms, `${props.line}-runs`)
	return (
		<DeskFold
			name={props.line}
			header={props.line}
			detail={`${stopsOn(props.line)} stops, every ${getEvery()} min, ${getRuns()}`}
			open={props.open ?? false}
		>
			<FormRow label="runs">
				<FormChoice
					name={`${props.line}-runs`}
					label={`${props.line} runs`}
					options={[`all day`, `peaks`, `nights`]}
				/>
			</FormRow>
			<FormRow label="every">
				<FormNumber
					name={`${props.line}-every`}
					label={`${props.line} every`}
					min={4}
					max={60}
					step={2}
					unit="min"
					value={getEvery()}
					onChange={setEvery}
				/>
			</FormRow>
			<FormRow label="notices">
				<FormSwitch
					name={`${props.line}-notices`}
					label={`${props.line} notices`}
				/>
			</FormRow>
		</DeskFold>
	)
}

/**
 * Give the keys to a stop's row. The list comes to rest on a whole row, so
 * the story never opens with the first one in view cut in half.
 */
function goToRow(stop: string): void {
	const row = document.querySelector<HTMLElement>(
		`jump-list li[data-row="${stop}"]`,
	)
	const scroller = row?.closest<HTMLElement>(`list-scroll`)
	if (!row || !scroller) return
	row.focus()
	const height = row.offsetHeight
	if (height > 0) {
		scroller.scrollTop = Math.ceil(scroller.scrollTop / height) * height
	}
}

function NetworkSheet(props: { open?: `jump` | `question` }): SpaElement {
	const getClosed = useGetter(closedStopsAtom)
	const getQuestion = useGetter(networkQuestionAtom)
	const getNote = useGetter(networkNoteAtom)
	onMount(() => {
		resetNetwork()
		if (props.open === undefined) return
		// After the sheet has taken the keys to its first row.
		requestAnimationFrame(() => {
			if (props.open === `question`) {
				// The question hangs off whatever has the keys.
				goToRow(`Kyoto Street`)
				ask(`close`, `Kyoto Street`)
				return
			}
			goToRow(`Harbour East`)
			setState(jumpListAtoms, `stops`, (now) => ({
				...now,
				open: true,
				group: `h`,
				lit: `h`,
			}))
		})
	})
	return (
		<FormSheet
			title="Network"
			columns={[`stops`, `lines`, `pending`]}
			keys={KEYS}
		>
			<JumpList
				name="stops"
				title="stops"
				groups={stopGroups(getClosed(), getNote())}
				onStrike={strike}
			/>
			<FormColumn title="lines">
				{NETWORK_LINES.map((line) => (
					<LineFold key={line} line={line} open={line === `coast`} />
				))}
			</FormColumn>
			<FormColumn title="pending">
				<FormRow label="closed stops">{getClosed().length}</FormRow>
				<FormRow label="latest">{getClosed().at(-1) ?? `none`}</FormRow>
				<FormRow remark={getNote().at === `pending` ? getNote().text : ``}>
					<demo-row>
						<FormButton
							variant="accent"
							onClick={() => {
								ask(getClosed().length === 0 ? `nothing` : `publish`)
							}}
						>
							publish
						</FormButton>
						<FormButton
							onClick={() => {
								ask(getClosed().length === 0 ? `nothing` : `discard`)
							}}
						>
							discard
						</FormButton>
					</demo-row>
				</FormRow>
			</FormColumn>
			<DeskMessage
				open={getQuestion().open}
				caption={caption(getQuestion(), getClosed().length)}
				message={message(getQuestion())}
				answers={answers(getQuestion())}
				onDismiss={dismiss}
			/>
		</FormSheet>
	)
}

/**
 * The long list and the expander as they are at a desk: a column that
 * scrolls under letters hung in its margin, and rows that have rows filed
 * under them.
 */
export function Lists(): SpaElement {
	return <NetworkSheet />
}

/** The list with its index of letters out, as `g` leaves it. */
export function Jumping(): SpaElement {
	return <NetworkSheet open="jump" />
}

/** A question hung off the stop it is about, as `x` on a stop leaves it. */
export function Asking(): SpaElement {
	return <NetworkSheet open="question" />
}
