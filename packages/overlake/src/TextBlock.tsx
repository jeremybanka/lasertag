import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./TextBlock.module.css"

/**
 * The Windows Phone text styles. Hierarchy comes from size and weight, never
 * from rules or boxes.
 */
export type TextVariant =
	| `normal`
	| `subtle`
	| `small`
	| `accent`
	| `title-1`
	| `title-2`
	| `title-3`
	| `large`
	| `extra-large`
	| `group-header`
	| `huge`

export function TextBlock(
	props: ForwardableProps<{
		children?: Children
		variant?: TextVariant
	}>,
): SpaElement {
	return (
		<text-block class={css.class} data-variant={props.variant ?? `normal`}>
			{props.children}
		</text-block>
	)
}
