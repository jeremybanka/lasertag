import type { SpaElement } from "@atom.io/spa"
import { onCommit, useId } from "@atom.io/spa"

import css from "./DeskMessage.module.css"
import { FormButton } from "./FormButton.tsx"

export type DeskMessageAction = {
	label: string
	/** The letter that gives this answer. It is printed in the button. */
	key: string
	variant?: `accent` | `outline`
	onClick?: () => void
}

/** From answer to answer, on the arrows only: the letters are answers. */
const STEPS: Record<string, -1 | 1> = {
	ArrowLeft: -1,
	ArrowUp: -1,
	ArrowRight: 1,
	ArrowDown: 1,
}

/**
 * The message box at a desk. It is the phone's: a band docked to the top of
 * the window and as wide as it, not a card afloat in the middle. It is set
 * on the page's own left margin, in the page's own sizes, and its answers
 * are one row tall.
 *
 * A question has few answers, so each has a letter and the letter is enough:
 * nothing has to be reached for. Enter gives the answer the keys are on,
 * which is the first to begin with. The arrows and Tab go between answers.
 * Escape backs out, and `onDismiss` hears of it.
 *
 * `open` is yours to hold, as it is on the phone.
 */
export function DeskMessage(props: {
	open: boolean
	caption: string
	message?: string
	actions: DeskMessageAction[]
	onDismiss?: () => void
}): SpaElement {
	const captionId = useId()
	let dialog: HTMLDialogElement | null = null
	onCommit(
		() => props.open,
		(open) => {
			if (open && dialog !== null && !dialog.open) dialog.showModal()
		},
	)
	return (
		<desk-message class={css.class}>
			<dialog
				ref={(element) => {
					dialog = element
				}}
				data-state={props.open ? `open` : `closed`}
				aria-labelledby={captionId}
				onCancel={(event) => {
					event.preventDefault()
					props.onDismiss?.()
				}}
				onAnimationEnd={(event) => {
					if (event.target !== event.currentTarget || props.open) return
					event.currentTarget.close()
				}}
				onKeyDown={(event) => {
					// The page behind is not listening.
					event.stopPropagation()
					if (event.ctrlKey || event.metaKey || event.altKey) return
					const key =
						event.key.length === 1 ? event.key.toLowerCase() : event.key
					const action = props.actions.find((each) => each.key === key)
					if (action !== undefined) {
						event.preventDefault()
						action.onClick?.()
						return
					}
					const step = STEPS[key]
					if (step === undefined) return
					event.preventDefault()
					const answers = [
						...event.currentTarget.querySelectorAll<HTMLElement>(`button`),
					]
					const at = answers.indexOf(document.activeElement as HTMLElement)
					answers[at + step]?.focus()
				}}
			>
				<header>
					<h2 id={captionId}>{props.caption}</h2>
					{props.message ? <p>{props.message}</p> : null}
				</header>
				<footer>
					{props.actions.map((action) => (
						<FormButton
							key={action.key}
							hint={action.key}
							variant={action.variant ?? `outline`}
							onClick={() => {
								action.onClick?.()
							}}
						>
							{action.label}
						</FormButton>
					))}
				</footer>
			</dialog>
		</desk-message>
	)
}
