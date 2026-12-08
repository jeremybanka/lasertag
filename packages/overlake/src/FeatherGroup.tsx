import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./FeatherGroup.module.css"

/**
 * Marks its children as the parts of a feathered turnstile. Inside a
 * `TurnstileView` with `feather` set, each child swings in or out on its own,
 * a moment after the one before it: the page title first, then each row of
 * the list.
 *
 * The group draws nothing and takes no part in layout: its children are laid
 * out as if they sat directly in the group's parent. Where a page has several
 * groups, `order` decides which goes first; groups with the same `order` go
 * in document order.
 *
 * Each child must be able to take a transform, so give bare text a block
 * element of its own.
 */
export function FeatherGroup(
	props: ForwardableProps<{
		children?: Children
		order?: number
	}>,
): SpaElement {
	return (
		<feather-group class={css.class} data-feather={props.order ?? 0}>
			{props.children}
		</feather-group>
	)
}
