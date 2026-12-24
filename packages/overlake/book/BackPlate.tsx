import type { SpaElement } from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import css from "./BackPlate.module.css"
import { ButtonLine } from "./ButtonLine.tsx"
import { RowSketch } from "./RowSketch.tsx"
import { useStep } from "./use-step.ts"

const LETTERS = [
	{ text: `Ana Ferreira`, about: `The winter timetable` },
	{ text: `Kofi Mensah`, about: `Two posters for the hall` },
	{ text: `Lin Wei`, about: `Lifts at Harbour East` },
	{ text: `Lars Holm`, about: `Keys for the depot` },
]

/** A list on a phone, and the letters in it. Back goes out, or `retraces`. */
export function BackPlate(props: { retraces: boolean }): SpaElement {
	/** Which letter is open, counted from one, or none for the list. */
	const [getOpen, setOpen] = useStep()
	const letter = () => LETTERS[getOpen() - 1]
	return (
		<back-plate class={css.class}>
			<back-page>
				{letter() === undefined ? (
					<RowSketch rows={LETTERS.map(({ text }) => ({ text }))} />
				) : (
					<>
						<TextBlock variant="title-2">{letter()?.about}</TextBlock>
						<TextBlock variant="subtle">{letter()?.text}</TextBlock>
					</>
				)}
			</back-page>
			<ButtonLine>
				<PushButton
					disabled={getOpen() === LETTERS.length}
					onClick={() => {
						setOpen(getOpen() + 1)
					}}
				>
					{getOpen() === 0 ? `open first` : `next letter`}
				</PushButton>
				<PushButton
					disabled={getOpen() === 0}
					onClick={() => {
						setOpen(props.retraces ? getOpen() - 1 : 0)
					}}
				>
					back
				</PushButton>
			</ButtonLine>
		</back-plate>
	)
}
