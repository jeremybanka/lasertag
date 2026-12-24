import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import css from "./PushButton.module.css"
import { SkyWindow } from "./SkyWindow.tsx"
import { tilt } from "./tilt.ts"

/**
 * The standard button: a three-pixel outline that inverts while pressed,
 * and opens onto the sky while a mouse is on it.
 * `accent` fills it with the accent color for the one primary action on a
 * page; `danger` is red, for an action that cannot be undone.
 */
export function PushButton(
	props: ForwardableProps<{
		children?: Children
		variant?: `outline` | `accent` | `danger`
		type?: `button` | `submit` | `reset`
		disabled?: boolean
		stretch?: boolean
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	return (
		<push-button
			class={css.class}
			data-variant={props.variant ?? `outline`}
			data-stretch={props.stretch ? `` : undefined}
		>
			<button
				type={props.type ?? `button`}
				disabled={props.disabled}
				onClick={props.onClick}
				{...tilt}
			>
				<button-sky>
					<SkyWindow depth="type" />
				</button-sky>
				<span>{props.children}</span>
			</button>
		</push-button>
	)
}
