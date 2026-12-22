import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import { SkyWindow } from "../SkyWindow.tsx"
import css from "./FormButton.module.css"

/**
 * The push button at a desk: the same outline that inverts while pressed,
 * one row tall, with no tilt, because nothing is pressing on the glass. It
 * answers the pointer before the click by opening onto the sky, and it
 * prints the key that does the same thing, so the button teaches its own
 * shortcut.
 */
export function FormButton(
	props: ForwardableProps<{
		children?: Children
		hint?: string | undefined
		variant?: `accent` | `outline`
		disabled?: boolean
		onClick?: () => void
	}>,
): SpaElement {
	return (
		<form-button class={css.class} data-variant={props.variant ?? `outline`}>
			<button
				type="button"
				data-stop=""
				disabled={props.disabled}
				onClick={() => {
					props.onClick?.()
				}}
			>
				<button-sky>
					<SkyWindow depth="type" />
				</button-sky>
				{props.hint ? <kbd>{props.hint}</kbd> : null}
				<span>{props.children}</span>
			</button>
		</form-button>
	)
}
