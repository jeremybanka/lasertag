import type { SpaElement } from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import { ButtonLine } from "./ButtonLine.tsx"
import css from "./NewsPlate.module.css"
import { RowSketch } from "./RowSketch.tsx"
import { useStep } from "./use-step.ts"

const LETTERS = [`Ana Ferreira`, `Kofi Mensah`, `Lin Wei`, `Lars Holm`]
const ROOM = 4

/** A list that more arrives in: at once if it `moves`, or when it is turned to. */
export function NewsPlate(props: { moves: boolean }): SpaElement {
	const [getCome, setCome] = useStep()
	const [getSeen, setSeen] = useStep()
	const rows = (): string[] => {
		const [come, seen] = [getCome(), getSeen()]
		const shown = props.moves ? come : seen
		const arrived = Array.from({ length: shown }, (_, at) => `Letter ${at + 1}`)
		return [...arrived.reverse(), ...LETTERS].slice(0, ROOM)
	}
	const waiting = (): number => getCome() - getSeen()
	return (
		<news-plate class={css.class}>
			<RowSketch rows={rows().map((text) => ({ text }))} />
			<ButtonLine>
				<PushButton
					onClick={() => {
						setCome(getCome() + 1)
					}}
				>
					send one
				</PushButton>
				{props.moves ? null : (
					<PushButton
						disabled={waiting() === 0}
						onClick={() => {
							setSeen(getCome())
						}}
					>
						{waiting()} waiting
					</PushButton>
				)}
			</ButtonLine>
		</news-plate>
	)
}
