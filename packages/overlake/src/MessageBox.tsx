import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit } from "@atom.io/spa"

import type { LayerOptions } from "./foundations/layers.ts"
import { layer } from "./foundations/layers.ts"
import type { PresenceOptions } from "./foundations/presence.ts"
import { presence } from "./foundations/presence.ts"
import type { Binding } from "./foundations/surface.ts"
import css from "./MessageBox.module.css"
import { SkyWindow } from "./SkyWindow.tsx"
import { PushButton } from "./PushButton.tsx"

export type MessageBoxAction = {
	label: string
	variant?: `outline` | `accent` | `danger`
	onClick?: () => void
}

/**
 * A question that must be answered before anything else. It is not a floating
 * card: it is a band docked to an edge of the screen, the bottom one on a
 * phone and the top one on anything wider, that swivels into place. It takes
 * one or two buttons.
 *
 * `open` is yours to hold. `onDismiss` fires when the user backs out with
 * Escape or the back button; a touch beside the box does nothing, since it
 * must be answered. Each action's `onClick` fires when it is chosen. Set
 * `open` to false in response and the box swivels away, and closes once it
 * has.
 *
 * This is the library's dialog and alert dialog.
 */
export function MessageBox(
	props: ForwardableProps<{
		open: boolean
		caption: string
		title?: string
		message?: string
		children?: Children
		actions?: MessageBoxAction[]
		onDismiss?: () => void
	}>,
): SpaElement {
	let dialog: HTMLDialogElement | null = null
	let layered: Binding<LayerOptions> | undefined
	let leaving: Binding<PresenceOptions> | undefined
	const layering = (): LayerOptions => ({
		open: props.open,
		surface: `phone`,
		outsidePress: false,
		onDismiss: () => {
			props.onDismiss?.()
		},
	})
	const following = (): PresenceOptions => ({
		open: props.open,
		onExited: () => {
			if (dialog?.open === true) dialog.close()
		},
	})
	onCleanup(() => {
		layered?.dispose()
		leaving?.dispose()
	})
	onCommit(
		() => props.open,
		(open) => {
			if (open && dialog !== null && !dialog.open) {
				dialog.showModal()
				// Enter should never be the dangerous answer.
				dialog
					.querySelector<HTMLElement>(
						`:scope > footer > :not([data-variant="danger"]) > button`,
					)
					?.focus()
			}
			layered?.update(layering())
			leaving?.update(following())
		},
	)
	return (
		<message-box class={css.class}>
			<dialog
				ref={(element) => {
					dialog = element
					if (element === null || layered !== undefined) return
					layered = layer(element, layering())
					leaving = presence(element, following())
				}}
				data-state={props.open ? `open` : `closed`}
			>
				<header>
					<SkyWindow />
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
