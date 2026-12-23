import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import { TextBlock } from "../src/TextBlock.tsx"
import { TextBox } from "../src/TextBox.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./DraftPlate.module.css"
import { draftAtoms } from "./plate-state.ts"
import { useStep } from "./use-step.ts"

/** An answer half written, which can be left, and is there again if it `keeps`. */
export function DraftPlate(props: { keeps: boolean }): SpaElement {
	const id = useId()
	const getDraft = useGetter(draftAtoms, id)
	const setDraft = useSetter(draftAtoms, id)
	const dispose = useDisposal()
	const [getAway, setAway] = useStep()
	onCleanup(() => {
		dispose(draftAtoms, id)
	})
	return (
		<draft-plate class={css.class}>
			{getAway() === 0 ? (
				<TextBox
					header="Answer to Ana Ferreira"
					value={getDraft()}
					onInput={(text) => {
						setDraft(text)
					}}
				/>
			) : (
				<TextBlock variant="subtle">
					{props.keeps && getDraft() !== `` ? `answer begun` : `no answer`}
				</TextBlock>
			)}
			<ButtonLine>
				{getAway() === 0 ? (
					<PushButton
						onClick={() => {
							setAway(1)
							if (!props.keeps) setDraft(``)
						}}
					>
						leave
					</PushButton>
				) : (
					<PushButton
						onClick={() => {
							setAway(0)
						}}
					>
						{props.keeps && getDraft() !== `` ? `keep writing` : `answer`}
					</PushButton>
				)}
			</ButtonLine>
		</draft-plate>
	)
}
