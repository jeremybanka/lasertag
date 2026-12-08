import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import type { JSX } from "@atom.io/spa/jsx-runtime"

import css from "./IconButton.module.css"
import type { IconName } from "./icons.ts"
import { MetroIcon } from "./MetroIcon.tsx"

/**
 * The application bar's button: a glyph in a ring. The ring inverts while
 * pressed. `label` always names the button for assistive technology;
 * `showLabel` also prints it underneath, as an expanded application bar does.
 */
export function IconButton(
	props: ForwardableProps<{
		icon: IconName
		label: string
		showLabel?: boolean
		disabled?: boolean
		onClick?: JSX.IntrinsicElements[`button`][`onClick`]
	}>,
): SpaElement {
	return (
		<icon-button class={css.class}>
			<button
				type="button"
				aria-label={props.label}
				title={props.label}
				disabled={props.disabled}
				onClick={props.onClick}
			>
				<icon-ring>
					<MetroIcon name={props.icon} />
				</icon-ring>
				{props.showLabel ? <small>{props.label}</small> : null}
			</button>
		</icon-button>
	)
}
