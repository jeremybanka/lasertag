import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { mapChildren } from "@atom.io/spa/children"

import css from "./ExpanderView.module.css"

/**
 * A heading that opens to show what is filed under it. The items hang from a
 * rule at the left and drop into place one after another.
 *
 * Each child is one item. Give children keys when the list can reorder.
 *
 * This is the library's accordion and collapsible.
 */
export function ExpanderView(
	props: ForwardableProps<{
		header: string
		detail?: string
		children?: Children
		open?: boolean
	}>,
): SpaElement {
	const items = mapChildren(
		() => props.children,
		(child, index, key) => (
			<li key={key} style={{ "--item": index }}>
				{child}
			</li>
		),
	)
	return (
		<expander-view class={css.class}>
			<details open={props.open ?? false}>
				<summary>
					<strong>{props.header}</strong>
					{props.detail ? <small>{props.detail}</small> : null}
				</summary>
				<ul>{items()}</ul>
			</details>
		</expander-view>
	)
}
