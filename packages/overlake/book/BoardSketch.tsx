import type { SpaElement } from "@atom.io/spa"

import { PushButton } from "../src/PushButton.tsx"
import css from "./BoardSketch.module.css"
import { ButtonLine } from "./ButtonLine.tsx"
import { useStep } from "./use-step.ts"

const COLUMNS = [`to do`, `doing`, `done`]

/** Three columns and a card, which can be moved by hand if it is `movable`. */
export function BoardSketch(props: { movable: boolean }): SpaElement {
	const [getColumn, setColumn] = useStep()
	let from: number | undefined
	return (
		<board-sketch
			class={css.class}
			data-movable={props.movable ? `` : undefined}
		>
			<board-columns>
				{COLUMNS.map((name, index) => (
					<section key={name}>
						<strong>{name}</strong>
						{getColumn() === index ? (
							<board-card
								onPointerDown={(event) => {
									if (!props.movable) return
									event.preventDefault()
									from = event.clientX
									event.currentTarget.setPointerCapture(event.pointerId)
								}}
								onPointerMove={(event) => {
									if (from === undefined) return
									event.currentTarget.style.translate = `${event.clientX - from}px`
								}}
								onPointerUp={(event) => {
									if (from === undefined) return
									from = undefined
									const card = event.currentTarget
									card.style.translate = ``
									const board = card.closest(`board-columns`)
									if (board === null) return
									const { left, width } = board.getBoundingClientRect()
									const over = Math.floor(
										((event.clientX - left) / width) * COLUMNS.length,
									)
									setColumn(Math.min(Math.max(over, 0), COLUMNS.length - 1))
								}}
								onPointerCancel={(event) => {
									from = undefined
									event.currentTarget.style.translate = ``
								}}
							>
								Mend the clock
							</board-card>
						) : null}
					</section>
				))}
			</board-columns>
			<ButtonLine>
				<PushButton
					onClick={() => {
						setColumn((getColumn() + 1) % COLUMNS.length)
					}}
				>
					move on
				</PushButton>
			</ButtonLine>
		</board-sketch>
	)
}
