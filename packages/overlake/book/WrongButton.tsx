import type { Children, SpaElement } from "@atom.io/spa"

import css from "./WrongButton.module.css"

/** A button that goes grey under a pointer, gives way late, or has round ends. */
export function WrongButton(props: {
	fault: `grey` | `late` | `round`
	children?: Children
}): SpaElement {
	const press = (button: HTMLButtonElement): void => {
		if (props.fault === `late`)
			button.animate(
				[{ background: `var(--fg-color)`, color: `var(--bg-color)` }, {}],
				{ delay: 600, duration: 300 },
			)
	}
	return (
		<wrong-button class={css.class} data-fault={props.fault}>
			<button
				type="button"
				onClick={(event) => {
					press(event.currentTarget)
				}}
			>
				{props.children}
			</button>
		</wrong-button>
	)
}
