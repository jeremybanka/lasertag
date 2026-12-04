import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { DeskFold } from "./desk/DeskFold.tsx"
import type { DeskMessageAction } from "./desk/DeskMessage.tsx"
import { DeskMessage } from "./desk/DeskMessage.tsx"
import {
	formNumberAtoms,
	formStatusAtoms,
	formTextAtoms,
} from "./desk/form-state.ts"
import { FormButton } from "./desk/FormButton.tsx"
import { FormChoice } from "./desk/FormChoice.tsx"
import { FormColumn } from "./desk/FormColumn.tsx"
import { FormRow } from "./desk/FormRow.tsx"
import type { SheetKey } from "./desk/FormSheet.tsx"
import { FormSheet } from "./desk/FormSheet.tsx"
import { FormSlider } from "./desk/FormSlider.tsx"
import { FormSwitch } from "./desk/FormSwitch.tsx"
import { JumpList } from "./desk/JumpList.tsx"
import { jumpListAtoms } from "./desk/list-state.ts"
import type { NetworkQuestion } from "./desk/network-state.ts"
import {
	closedStopsAtom,
	linesAt,
	NETWORK_LINES,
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

function say(news: string): void {
	setState(formStatusAtoms, `form`, news)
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
	say(`reopened ${stop}`)
}

function closeStop(): void {
	const { stop } = getState(networkQuestionAtom)
	setState(closedStopsAtom, (now) => [...now, stop])
	dismiss()
	say(`closed ${stop}`)
}

function publish(): void {
	const count = getState(closedStopsAtom).length
	setState(closedStopsAtom, [])
	dismiss()
	say(`published ${changes(count)}`)
}

function discard(): void {
	const count = getState(closedStopsAtom).length
	setState(closedStopsAtom, [])
	dismiss()
	say(`discarded ${changes(count)}`)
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

function answers(question: NetworkQuestion): DeskMessageAction[] {
	switch (question.about) {
		case `close`:
			return [
				{ label: `close it`, key: `c`, variant: `accent`, onClick: closeStop },
				{ label: `keep it`, key: `k`, onClick: dismiss },
			]
		case `publish`:
			return [
				{ label: `publish`, key: `p`, variant: `accent`, onClick: publish },
				{ label: `not yet`, key: `n`, onClick: dismiss },
			]
		case `discard`:
			return [
				{ label: `discard`, key: `d`, variant: `accent`, onClick: discard },
				{ label: `keep`, key: `k`, onClick: dismiss },
			]
		case `nothing`:
			return [{ label: `ok`, key: `o`, variant: `accent`, onClick: dismiss }]
	}
}

/** One line of the network: a fold with its settings filed under it. */
function LineFold(props: { line: string; open?: boolean }): SpaElement {
	const getEvery = useGetter(formNumberAtoms, `${props.line}-every`)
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
				<FormSlider
					name={`${props.line}-every`}
					label={`${props.line} every`}
					min={4}
					max={60}
					step={2}
					unit="min"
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

function NetworkSheet(props: { open?: `jump` | `question` }): SpaElement {
	const getClosed = useGetter(closedStopsAtom)
	const getQuestion = useGetter(networkQuestionAtom)
	onMount(() => {
		resetNetwork()
		if (props.open === undefined) return
		// After the sheet has taken the keys to its first row.
		requestAnimationFrame(() => {
			if (props.open === `question`) {
				ask(`close`, `Kyoto Street`)
				return
			}
			document
				.querySelector<HTMLElement>(`jump-list li[data-row="Harbour East"]`)
				?.focus()
			setState(jumpListAtoms, `stops`, (now) => ({
				...now,
				open: true,
				group: `h`,
				lit: `h`,
			}))
		})
	})
	return (
		<FormSheet title="Network" hue="blue" keys={KEYS}>
			<JumpList
				name="stops"
				title="stops"
				groups={stopGroups(getClosed())}
				onJump={(label) => {
					say(`stops under ${label}`)
				}}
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
				<FormRow>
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
				actions={answers(getQuestion())}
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

/** A question docked to the top of the window, as `x` on a stop leaves it. */
export function Asking(): SpaElement {
	return <NetworkSheet open="question" />
}
