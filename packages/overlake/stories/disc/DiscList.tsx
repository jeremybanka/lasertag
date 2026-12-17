import type { Children, SpaElement } from "@atom.io/spa"

import { SigilMark } from "../../src/SigilMark.tsx"
import css from "./DiscList.module.css"

export type DiscLine = {
	id: string
	/** A seal in front, for a line that is about an id. */
	seal?: string
	arriving?: boolean
	still?: string | undefined
	lead?: string
	words: Children
	tail?: string
	current?: boolean
	onClick?: () => void
}

/**
 * Lines of a timetable to press: a figure, words, and a figure. The heading,
 * the rows' height and the mark on the current one are the desk's, so a list
 * here and a form beside it line up.
 */
export function DiscList(props: {
	title: string
	lines: DiscLine[]
}): SpaElement {
	return (
		<disc-list class={css.class}>
			<header>{props.title}</header>
			<ul>
				{props.lines.map((line) => (
					<li key={line.id}>
						<button
							type="button"
							disabled={line.onClick === undefined}
							aria-current={line.current ? `true` : undefined}
							onClick={line.onClick}
						>
							<line-lead>
								{line.seal === undefined ? null : (
									<SigilMark
										name={line.seal}
										look="ink"
										cells={9}
										width="18px"
										strength={0.65}
										arriving={line.arriving ?? false}
									/>
								)}
								{line.still === undefined ? null : (
									<img src={line.still} alt="" />
								)}
								{line.lead}
							</line-lead>
							<strong>{line.words}</strong>
							<small>{line.tail}</small>
						</button>
					</li>
				))}
			</ul>
		</disc-list>
	)
}
