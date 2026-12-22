import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"

import css from "./ListRow.module.css"
import { slideIn } from "./slide-in.ts"
import { tilt } from "./tilt.ts"

/**
 * One line of a list: a large name, a quieter line under it, and, if you
 * like, a picture in front. There are no dividers between rows. Size and
 * space do that work. `trailing` stands at the row's far end: a count of
 * what is new, say.
 */
export function ListRow(
	props: ForwardableProps<{
		primary: string
		secondary?: string
		leading?: Children
		trailing?: Children
		onClick?: () => void
	}>,
): SpaElement {
	return (
		<list-row class={css.class}>
			<button
				type="button"
				data-content=""
				onClick={() => {
					props.onClick?.()
				}}
				{...tilt}
			>
				{props.leading ? <row-art>{props.leading}</row-art> : null}
				<row-text>
					<strong {...slideIn(1)}>{props.primary}</strong>
					{props.secondary ? (
						<small {...slideIn(2)}>{props.secondary}</small>
					) : null}
				</row-text>
				{props.trailing ? <row-trail>{props.trailing}</row-trail> : null}
			</button>
		</list-row>
	)
}
