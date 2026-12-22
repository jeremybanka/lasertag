import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { fromIso } from "../src/dates.ts"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { DeskCanvas } from "./desk/DeskCanvas.tsx"
import { DeskWorld } from "../src/desk/DeskWorld.tsx"
import { mail, resetMail } from "./desk/mail.ts"
import { music, resetMusic } from "./desk/music.ts"
import {
	formFlagAtoms,
	formNumberAtoms,
	formNoteAtoms,
	formTextAtoms,
	resetForm,
	STOPS,
} from "./desk/form-state.ts"
import {
	KeptCheck,
	KeptChoice,
	KeptDate,
	KeptField,
	KeptNumber,
	KeptPicker,
	KeptSwitch,
} from "./desk/kept.tsx"
import { FormButton } from "../src/desk/FormButton.tsx"
import { FormColumn } from "../src/desk/FormColumn.tsx"
import { FormRow } from "../src/desk/FormRow.tsx"
import { FormSheet } from "../src/desk/FormSheet.tsx"

/** The desk, looking at its first place. */
export function Workbench(): SpaElement {
	resetMail()
	return <DeskWorld of={mail} />
}

/** The desk pulled back: every place at once, each reduced to a sketch. */
export function Overview(): SpaElement {
	resetMail(`out`)
	return <DeskWorld of={mail} />
}

/** The desk with the cursor row's hints hung under the row. */
export function Rail(): SpaElement {
	resetMail()
	mail.pointAt(0, 0, `inbox-5`)
	mail.noteInput(`keys`)
	onMount(() => {
		requestAnimationFrame(() => mail.askHint(`keys`))
	})
	return <DeskWorld of={mail} />
}

/**
 * Another app's desk: two places, its own records, and its own commands.
 * All there is to it is in `desk/music.ts`.
 */
export function Music(): SpaElement {
	resetMusic()
	return <DeskWorld of={music} />
}

/**
 * One target as big as the window, with hints sprung from the pointer: the
 * one kind of place they are for.
 */
export function Canvas(): SpaElement {
	return <DeskCanvas start="hints" />
}

function nightsBetween(leaving: string, returning: string): string {
	const from = fromIso(leaving)
	const to = fromIso(returning)
	if (from === undefined || to === undefined) return ``
	const nights = Math.round(
		(Date.UTC(to.year, to.month - 1, to.day) -
			Date.UTC(from.year, from.month - 1, from.day)) /
			86_400_000,
	)
	if (nights < 0) return `before leaving`
	return nights === 1 ? `1 night` : `${nights} nights`
}

/** The form says what it did on the row that did it. */
function book(): void {
	setState(formNoteAtoms, `book`, `booked`)
}

function discard(): void {
	resetForm()
	setState(formNoteAtoms, `book`, `discarded`)
}

/** A railcard number is sixteen digits, however they are spaced. */
function cardIsWrong(card: string): boolean {
	const digits = card.replaceAll(/\s/g, ``)
	return digits !== `` && !/^\d{16}$/.test(digits)
}

function Journey(): SpaElement {
	const getLeaving = useGetter(formTextAtoms, `leaving`)
	const getReturning = useGetter(formTextAtoms, `returning`)
	const getCard = useGetter(formTextAtoms, `card`)
	return (
		<FormColumn>
			<FormRow label="from">
				<KeptField name="from" label="From" placeholder="a stop" />
			</FormRow>
			<FormRow label="to" remark="type to narrow">
				<KeptPicker name="to" label="To" items={STOPS} />
			</FormRow>
			<FormRow label="leaving">
				<KeptDate name="leaving" label="Leaving" />
			</FormRow>
			<FormRow
				label="returning"
				remark={nightsBetween(getLeaving(), getReturning())}
			>
				<KeptDate name="returning" label="Returning" />
			</FormRow>
			<FormRow label="fare">
				<KeptChoice
					name="fare"
					label="Fare"
					options={[`standard`, `quiet`, `first`]}
				/>
			</FormRow>
			<FormRow label="seats">
				<KeptNumber name="seats" label="Seats" min={1} max={8} />
			</FormRow>
			<FormRow>
				<KeptCheck name="flexible">a day either side is fine</KeptCheck>
			</FormRow>
			<FormRow
				label="railcard"
				wrong={cardIsWrong(getCard())}
				remark={cardIsWrong(getCard()) ? `sixteen digits` : ``}
			>
				<KeptField
					name="card"
					label="Railcard"
					placeholder="sixteen digits"
					invalid={cardIsWrong(getCard())}
				/>
			</FormRow>
			<FormRow label="coach" remark="at the platform">
				<KeptField name="coach" label="Coach" placeholder="not yet" disabled />
			</FormRow>
			<FormRow>
				<KeptCheck name="bicycle" disabled>
					a bicycle space
				</KeptCheck>
			</FormRow>
		</FormColumn>
	)
}

function Notices(): SpaElement {
	return (
		<FormColumn>
			<FormRow label="delays">
				<KeptSwitch name="delays" label="Delays" />
			</FormRow>
			<FormRow label="platform changes">
				<KeptSwitch name="platforms" label="Platform changes" />
			</FormRow>
			<FormRow label="send by">
				<KeptChoice
					name="by"
					label="Send by"
					options={[`mail`, `message`, `both`]}
				/>
			</FormRow>
			<FormRow label="notice">
				<KeptNumber
					name="notice"
					label="Notice"
					min={5}
					max={120}
					step={5}
					unit="min"
				/>
			</FormRow>
			<FormRow label="strikes">
				<KeptSwitch name="strikes" label="Strikes" disabled />
			</FormRow>
			{/* How loud is not a figure anyone needs to the unit: a slider's work. */}
			<FormRow label="chime">
				<KeptNumber name="chime" label="Chime" min={0} max={10} slides />
			</FormRow>
			<FormRow>
				<KeptCheck name="quiet">nothing between ten and seven</KeptCheck>
			</FormRow>
			<FormRow label="note">
				<KeptField name="note" label="Note" placeholder="for the conductor" />
			</FormRow>
		</FormColumn>
	)
}

function Review(): SpaElement {
	const getFrom = useGetter(formTextAtoms, `from`)
	const getTo = useGetter(formTextAtoms, `to`)
	const getLeaving = useGetter(formTextAtoms, `leaving`)
	const getReturning = useGetter(formTextAtoms, `returning`)
	const getFare = useGetter(formTextAtoms, `fare`)
	const getSeats = useGetter(formNumberAtoms, `seats`)
	const isFlexible = useGetter(formFlagAtoms, `flexible`)
	const getNote = useGetter(formNoteAtoms, `book`)
	return (
		<FormColumn>
			<FormRow label="route">
				{getFrom()} to {getTo()}
			</FormRow>
			<FormRow label="out">{getLeaving()}</FormRow>
			<FormRow label="back" remark={isFlexible() ? `give or take a day` : ``}>
				{getReturning()}
			</FormRow>
			<FormRow label="seats">
				{getSeats()} {getFare()}
			</FormRow>
			<FormRow label="finding seats">
				<ProgressBar label="Finding seats" />
			</FormRow>
			<FormRow remark={getNote()}>
				<demo-row>
					<FormButton variant="accent" onClick={book}>
						book
					</FormButton>
					<FormButton onClick={discard}>discard</FormButton>
					<FormButton disabled>print</FormButton>
				</demo-row>
			</FormRow>
		</FormColumn>
	)
}

function TripForm(props: { open?: `date` }): SpaElement {
	resetForm()
	onMount(() => {
		if (props.open !== `date`) return
		// After the sheet has given the keys to its first control.
		requestAnimationFrame(() => {
			const field = document.querySelector<HTMLElement>(`form-date date-field`)
			field?.focus()
			field?.click()
		})
	})
	return (
		<FormSheet
			title="New trip"
			columns={[
				{ title: `journey`, view: () => <Journey /> },
				{ title: `notices`, view: () => <Notices /> },
				{ title: `review`, view: () => <Review /> },
			]}
		/>
	)
}

/**
 * The library's controls as they are at a desk: one row tall, lined up down
 * a column, answering the pointer and driven from the keys.
 */
export function Controls(): SpaElement {
	return <TripForm />
}

/** The form with a date's calendar out, as Enter leaves it. */
export function DateField(): SpaElement {
	return <TripForm open="date" />
}
