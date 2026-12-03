import type { Children, SpaElement } from "@atom.io/spa"

import css from "./ListRow.module.css"
import { tilt } from "./tilt.ts"

/**
 * One line of a list: a large name, a quieter line under it, and, if you
 * like, a picture in front. There are no dividers between rows. Size and
 * space do that work.
 */
export function ListRow(props: {
	primary: string
	secondary?: string
	leading?: Children
	onClick?: () => void
}): SpaElement {
	return (
		<list-row class={css.class}>
			<button
				type="button"
				onClick={() => {
					props.onClick?.()
				}}
				{...tilt}
			>
				{props.leading ? <row-art>{props.leading}</row-art> : null}
				<row-text>
					<strong>{props.primary}</strong>
					{props.secondary ? <small>{props.secondary}</small> : null}
				</row-text>
			</button>
		</list-row>
	)
}
