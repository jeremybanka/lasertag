import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import css from "./MessageBox.module.css"
import { PushButton } from "./PushButton.tsx"

export type MessageBoxAction = {
	label: string
	variant?: `outline` | `accent` | `danger`
	onClick?: () => void
}

/**
 * A question that must be answered before anything else. It is not a floating
 * card: it is a band docked to the top of the screen, as wide as the screen,
 * that swivels down into place. It takes one or two buttons.
 *
 * `open` is yours to hold. `onDismiss` fires when the user backs out with
 * Escape; each action's `onClick` fires when it is chosen. Set `open` to false
 * in response and the box swivels away.
 *
 * This is the library's dialog and alert dialog.
 */
export function MessageBox(props: {
	open: boolean
	caption: string
	title?: string
	message?: string
	children?: Children
	actions?: MessageBoxAction[]
	onDismiss?: () => void
}): SpaElement {
	let dialog: HTMLDialogElement | null = null
	onCommit(
		() => props.open,
		(open) => {
			if (open && dialog !== null && !dialog.open) dialog.showModal()
		},
	)
	return (
		<message-box class={css.class}>
			<dialog
				ref={(element) => {
					dialog = element
				}}
				data-state={props.open ? `open` : `closed`}
				onCancel={(event) => {
					event.preventDefault()
					props.onDismiss?.()
				}}
				onAnimationEnd={(event) => {
					if (event.target !== event.currentTarget || props.open) return
					event.currentTarget.close()
				}}
			>
				<header>
					{props.title ? <small>{props.title}</small> : null}
					<h2>{props.caption}</h2>
					{props.message ? <p>{props.message}</p> : null}
				</header>
				<main>{props.children}</main>
				<footer>
					{(props.actions ?? []).slice(0, 2).map((action, index) => (
						<PushButton
							key={index}
							stretch
							variant={action.variant ?? `outline`}
							onClick={() => {
								action.onClick?.()
							}}
						>
							{action.label}
						</PushButton>
					))}
				</footer>
			</dialog>
		</message-box>
	)
}
