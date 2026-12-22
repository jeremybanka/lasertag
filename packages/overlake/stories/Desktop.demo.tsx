import type { SpaElement } from "@atom.io/spa"
import { onMount, useGetter, useSetter } from "@atom.io/spa"
import { setState } from "atom.io"

import { fromIso } from "../src/dates.ts"
import { ProgressBar } from "../src/ProgressBar.tsx"
import { DeskCanvas } from "./desk/DeskCanvas.tsx"
import { DeskWorld } from "./desk/DeskWorld.tsx"
import { mail, resetMail } from "./desk/mail.ts"
import { music, resetMusic } from "./desk/music.ts"
import {
	formDateAtoms,
	formFlagAtoms,
	formNumberAtoms,
	formNoteAtoms,
	formTextAtoms,
	resetForm,
	STOPS,
} from "./desk/form-state.ts"
import { FormButton } from "./desk/FormButton.tsx"
import { FormCheck } from "./desk/FormCheck.tsx"
import { FormChoice } from "./desk/FormChoice.tsx"
import { FormColumn } from "./desk/FormColumn.tsx"
import { FormDate } from "./desk/FormDate.tsx"
import { FormField } from "./desk/FormField.tsx"
import { FormNumber } from "./desk/FormNumber.tsx"
import { FormPicker } from "./desk/FormPicker.tsx"
import { FormRow } from "./desk/FormRow.tsx"
import { FormSheet } from "./desk/FormSheet.tsx"
import { FormSlider } from "./desk/FormSlider.tsx"
import { FormSwitch } from "./desk/FormSwitch.tsx"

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

function TripForm(props: { open?: `date` }): SpaElement {
	const getFrom = useGetter(formTextAtoms, `from`)
	const getNote = useGetter(formNoteAtoms, `book`)
	const getTo = useGetter(formTextAtoms, `to`)
	const getLeaving = useGetter(formTextAtoms, `leaving`)
	const getReturning = useGetter(formTextAtoms, `returning`)
	const getFare = useGetter(formTextAtoms, `fare`)
	const getSeats = useGetter(formNumberAtoms, `seats`)
	const setSeats = useSetter(formNumberAtoms, `seats`)
	const getNotice = useGetter(formNumberAtoms, `notice`)
	const setNotice = useSetter(formNumberAtoms, `notice`)
	const getCard = useGetter(formTextAtoms, `card`)
	const isFlexible = useGetter(formFlagAtoms, `flexible`)
	onMount(() => {
		if (props.open !== `date`) return
		// After the sheet has put the form back as it began.
		requestAnimationFrame(() => {
			document.querySelector<HTMLElement>(`form-date > date-field`)?.focus()
			setState(formDateAtoms, `leaving`, { open: true, typed: `` })
		})
	})
	return (
		<FormSheet title="New trip" columns={[`journey`, `notices`, `review`]}>
			<FormColumn title="journey">
				<FormRow label="from">
					<FormField name="from" label="From" placeholder="a stop" />
				</FormRow>
				<FormRow label="to" remark="type to narrow">
					<FormPicker name="to" label="To" items={STOPS} />
				</FormRow>
				<FormRow label="leaving">
					<FormDate name="leaving" label="Leaving" />
				</FormRow>
				<FormRow
					label="returning"
					remark={nightsBetween(getLeaving(), getReturning())}
				>
					<FormDate name="returning" label="Returning" />
				</FormRow>
				<FormRow label="fare">
					<FormChoice
						name="fare"
						label="Fare"
						options={[`standard`, `quiet`, `first`]}
					/>
				</FormRow>
				<FormRow label="seats">
					<FormNumber
						name="seats"
						label="Seats"
						min={1}
						max={8}
						value={getSeats()}
						onChange={setSeats}
					/>
				</FormRow>
				<FormRow>
					<FormCheck name="flexible">a day either side is fine</FormCheck>
				</FormRow>
				<FormRow
					label="railcard"
					wrong={cardIsWrong(getCard())}
					remark={cardIsWrong(getCard()) ? `sixteen digits` : ``}
				>
					<FormField
						name="card"
						label="Railcard"
						placeholder="sixteen digits"
						invalid={cardIsWrong(getCard())}
					/>
				</FormRow>
				<FormRow label="coach" remark="at the platform">
					<FormField
						name="coach"
						label="Coach"
						placeholder="not yet"
						disabled
					/>
				</FormRow>
				<FormRow>
					<FormCheck name="bicycle" disabled>
						a bicycle space
					</FormCheck>
				</FormRow>
			</FormColumn>
			<FormColumn title="notices">
				<FormRow label="delays">
					<FormSwitch name="delays" label="Delays" />
				</FormRow>
				<FormRow label="platform changes">
					<FormSwitch name="platforms" label="Platform changes" />
				</FormRow>
				<FormRow label="send by">
					<FormChoice
						name="by"
						label="Send by"
						options={[`mail`, `message`, `both`]}
					/>
				</FormRow>
				<FormRow label="notice">
					<FormNumber
						name="notice"
						label="Notice"
						min={5}
						max={120}
						step={5}
						unit="min"
						value={getNotice()}
						onChange={setNotice}
					/>
				</FormRow>
				<FormRow label="strikes">
					<FormSwitch name="strikes" label="Strikes" disabled />
				</FormRow>
				{/* How loud is not a figure anyone needs to the unit: a slider's work. */}
				<FormRow label="chime">
					<FormSlider name="chime" label="Chime" min={0} max={10} />
				</FormRow>
				<FormRow>
					<FormCheck name="quiet">nothing between ten and seven</FormCheck>
				</FormRow>
				<FormRow label="note">
					<FormField name="note" label="Note" placeholder="for the conductor" />
				</FormRow>
			</FormColumn>
			<FormColumn title="review">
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
		</FormSheet>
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
