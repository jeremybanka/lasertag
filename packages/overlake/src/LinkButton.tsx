import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./LinkButton.module.css"

/** A hyperlink: plain text, underlined, in the foreground color. */
export function LinkButton(
	props: ForwardableProps<{
		href: string
		children?: Children
	}>,
): SpaElement {
	return (
		<link-button class={css.class}>
			<a href={props.href}>{props.children}</a>
		</link-button>
	)
}
