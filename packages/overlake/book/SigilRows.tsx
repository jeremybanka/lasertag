import type { SpaElement } from "@atom.io/spa"

import { SigilMark } from "../src/SigilMark.tsx"
import css from "./SigilRows.module.css"

/** One line of a list, and what its sigil is drawn from, if it has one. */
export type SigilRow = { text?: string; sigil?: string; tail?: string }

/** A list with sigils in a column before the words, or trailing after them. */
export function SigilRows(props: {
	rows: readonly SigilRow[]
	/** Wherever the words end, which is another place on every line. */
	trailing?: boolean
	/** All of them are coming and going. */
	moving?: boolean
}): SpaElement {
	return (
		<sigil-rows
			class={css.class}
			data-trailing={props.trailing ? `` : undefined}
		>
			<ol>
				{props.rows.map(({ text, sigil, tail }) => (
					<li key={`${text} ${sigil} ${tail}`}>
						<row-sigil>
							{sigil === undefined ? null : (
								<SigilMark
									name={sigil}
									label={text === undefined ? sigil : undefined}
									width="22px"
									strength={0.8}
									arriving={props.moving ?? false}
								/>
							)}
						</row-sigil>
						<span>{text}</span>
						<small>{tail}</small>
					</li>
				))}
			</ol>
		</sigil-rows>
	)
}
