// cspell:ignore Northfield
import type { SpaElement } from "@atom.io/spa"

import { ListRow } from "../src/ListRow.tsx"
import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./UndoPlate.module.css"
import { useStep } from "./use-step.ts"

/** A letter to throw out, with a way back if it `forgives`, and not if not. */
export function UndoPlate(props: { forgives: boolean }): SpaElement {
	const [getGone, setGone] = useStep()
	return (
		<undo-plate class={css.class}>
			{getGone() === 0 ? (
				<ListRow
					primary="Kofi Mensah"
					secondary="Lift at Northfield out again"
				/>
			) : (
				<TextBlock variant="subtle">
					{props.forgives ? `Kofi Mensah: thrown out` : `no letters`}
				</TextBlock>
			)}
			<ButtonLine>
				{getGone() === 0 ? (
					<PushButton
						onClick={() => {
							setGone(1)
						}}
					>
						throw out
					</PushButton>
				) : props.forgives ? (
					<PushButton
						onClick={() => {
							setGone(0)
						}}
					>
						undo
					</PushButton>
				) : null}
			</ButtonLine>
		</undo-plate>
	)
}
