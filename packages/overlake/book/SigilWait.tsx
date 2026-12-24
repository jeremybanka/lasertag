import type { SpaElement } from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import { SigilMark } from "../src/SigilMark.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import { SigilRows } from "./SigilRows.tsx"
import css from "./SigilWait.module.css"
import { useStep } from "./use-step.ts"

const PEOPLE = [`Ana Ferreira`, `Lars Holm`, `Kofi Mensah`, `Lin Wei`]

/** Something is opened, and its own sigil moves, or `all` that there are do. */
export function SigilWait(props: { all?: boolean }): SpaElement {
	const [isOpening, setOpening] = useStep()
	return (
		<sigil-wait class={css.class}>
			{props.all ? (
				<SigilRows
					rows={PEOPLE.map((name) => ({ text: name, sigil: name }))}
					moving={isOpening() === 1}
				/>
			) : (
				<wait-opening>
					<SigilMark
						name="Winter timetable"
						width="110px"
						arriving={isOpening() === 1}
					/>
					<TextBlock variant="title-2">winter timetable</TextBlock>
				</wait-opening>
			)}
			<ButtonLine>
				<PushButton
					onClick={() => {
						setOpening(isOpening() === 1 ? 0 : 1)
					}}
				>
					{isOpening() === 1 ? `finish` : `open`}
				</PushButton>
			</ButtonLine>
		</sigil-wait>
	)
}
