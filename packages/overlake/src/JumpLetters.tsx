import type { SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import css from "./JumpLetters.module.css"

/** How many letters a row holds. `JumpLetters.module.css` has the same count. */
const ACROSS = 5

/**
 * The letters a `LongList` sets out in its jump list's sheet. One with a group
 * is a button; the one the list is at is filled, as a chosen date is, and has
 * the focus when the sheet opens. The arrows walk the grid.
 */
export function JumpLetters(props: {
	letters: string[]
	open: boolean
	chosen: string | undefined
	has: (letter: string) => boolean
	onTake: (letter: string) => void
}): SpaElement {
	let grid: HTMLElement | null = null
	onCommit(
		() => props.open,
		(open) => {
			if (!open) return
			grid
				?.querySelector<HTMLElement>(`[aria-current="true"]`)
				?.focus({ preventScroll: true })
		},
	)
	return (
		<jump-letters
			class={css.class}
			ref={(element) => {
				grid = element
			}}
			style={{ "--rows": Math.ceil(props.letters.length / ACROSS) }}
			onKeyDown={(event) => {
				const step: Record<string, number> = {
					ArrowRight: 1,
					ArrowLeft: -1,
					ArrowDown: ACROSS,
					ArrowUp: -ACROSS,
				}
				const by = step[event.key]
				if (by === undefined) return
				const buttons = [
					...event.currentTarget.querySelectorAll<HTMLElement>(`button`),
				]
				const at = buttons.findIndex((button) => button.matches(`:focus`))
				buttons[Math.min(Math.max(at + by, 0), buttons.length - 1)]?.focus()
				event.preventDefault()
			}}
		>
			{props.letters.map((letter) => (
				<button
					key={letter}
					type="button"
					data-label={letter}
					aria-current={props.chosen === letter ? `true` : undefined}
					// Not `disabled`: the arrows still walk across an empty letter.
					aria-disabled={!props.has(letter)}
					onClick={() => {
						if (props.has(letter)) props.onTake(letter)
					}}
				>
					{letter}
				</button>
			))}
		</jump-letters>
	)
}
