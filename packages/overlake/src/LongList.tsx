import type { Children, SpaElement } from "@atom.io/spa"

import { GroupHeader } from "./GroupHeader.tsx"
import css from "./LongList.module.css"

export type LongListGroup = {
	label: string
	rows: (() => Children)[]
}

/**
 * A list in groups. Each group's header stays pinned to the top of the list
 * while its rows scroll beneath it.
 */
export function LongList(props: { groups: LongListGroup[] }): SpaElement {
	return (
		<long-list class={css.class}>
			{props.groups.map((group, groupIndex) => (
				<section key={groupIndex}>
					<list-heading>
						<GroupHeader label={group.label} />
					</list-heading>
					<ul>
						{group.rows.map((Row, rowIndex) => (
							<li key={rowIndex}>
								<Row />
							</li>
						))}
					</ul>
				</section>
			))}
		</long-list>
	)
}
