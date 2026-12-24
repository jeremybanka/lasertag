import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { SkyWindow } from "overlake"

import css from "./LineList.module.css"

export type Line = {
	id: string
	/** What kind of thing it is, in a word, or when it is. */
	lead?: string
	words: string
	/** The rest of what there is to say of it, on the right. */
	tail?: Children | undefined
	/** What goes under it, softer. */
	under?: string | undefined
	/** A small picture before it. */
	picture?: Children
	/** How many groups it is in. */
	depth?: number
	current?: boolean
	tone?: `danger` | `pest` | undefined
	/** How much of it is done, from 0 to 1, if it is being done. */
	share?: number | undefined
	onPress?: ((event: MouseEvent) => void) | undefined
	onSecond?: () => void
}

/**
 * Lines to press: menus, layers, tracks, chapters. The one that is in hand is
 * set on the ink. The one under the pointer opens onto the sky.
 */
export function LineList(
	props: ForwardableProps<{
		label: string
		lines: readonly Line[]
		/** What to say where there are none. */
		empty?: string
	}>,
): SpaElement {
	return (
		<line-list class={css.class} role="group" aria-label={props.label}>
			{props.lines.length === 0 && props.empty !== undefined ? (
				<p>{props.empty}</p>
			) : null}
			{props.lines.map((line) => (
				<button
					key={line.id}
					type="button"
					tabIndex={-1}
					data-content=""
					data-line={line.id}
					data-tone={line.tone}
					data-still={line.onPress === undefined ? `` : undefined}
					aria-current={line.current ? `true` : undefined}
					style={{ "--depth": line.depth ?? 0 }}
					onClick={(event) => line.onPress?.(event)}
					onDblClick={() => line.onSecond?.()}
				>
					<line-sky>
						<SkyWindow depth="type" />
					</line-sky>
					{line.picture === undefined ? null : (
						<line-picture>{line.picture}</line-picture>
					)}
					<line-words>
						<span>
							{line.lead === undefined ? null : <small>{line.lead}</small>}
							{line.words}
						</span>
						{line.under === undefined ? null : <em>{line.under}</em>}
					</line-words>
					{line.tail === undefined ? null : <line-tail>{line.tail}</line-tail>}
					{line.share === undefined ? null : (
						<line-share style={{ scale: `${line.share} 1` }} />
					)}
				</button>
			))}
		</line-list>
	)
}
