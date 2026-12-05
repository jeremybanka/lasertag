import type { Children, SpaElement } from "@atom.io/spa"

import css from "./ExpanderView.module.css"

/**
 * A heading that opens to show what is filed under it. The items hang from a
 * rule at the left and drop into place one after another.
 *
 * This is the library's accordion and collapsible.
 */
export function ExpanderView(props: {
	header: string
	detail?: string
	items: (() => Children)[]
	open?: boolean
}): SpaElement {
	return (
		<expander-view class={css.class}>
			<details open={props.open ?? false}>
				<summary>
					<strong>{props.header}</strong>
					{props.detail ? <small>{props.detail}</small> : null}
				</summary>
				<ul>
					{props.items.map((Item, index) => (
						<li key={index} style={`--item: ${index}`}>
							<Item />
						</li>
					))}
				</ul>
			</details>
		</expander-view>
	)
}
