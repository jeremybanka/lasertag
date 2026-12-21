import type { SpaElement } from "@atom.io/spa"

import { keyShortcut } from "../../../src/foundations/index.ts"
import { MetroIcon } from "../../../src/MetroIcon.tsx"
import { tilt } from "../../../src/tilt.ts"
import css from "./CommandTile.module.css"
import type { FrameCommand } from "./frame-state.ts"

/**
 * A command pinned to a figure, as a small tile: the figure in one corner,
 * its icon in the other if it has one, and its word along the bottom, as a
 * tile's name is. With nothing pinned, it is the outline of a tile.
 *
 * It is one shape in two sizes: along the bar, where a press does the
 * command, and in the pad a command is pinned from, where a press puts it
 * there.
 */
export function CommandTile(props: {
	/** The key that is the same as pressing it. */
	figure: string
	command: FrameCommand | undefined
	size: `bar` | `pad`
	/** Said in place of the command's word. */
	say?: string | undefined
	/** What pressing it does, where that is not the command. */
	label?: string | undefined
	/** Whether it is the one being pinned. */
	marked?: boolean | undefined
	disabled?: boolean | undefined
	onPress: () => void
	/** The other button, or a finger held on it. */
	onAsk?: (() => void) | undefined
}): SpaElement {
	return (
		<button
			class={css.class}
			type="button"
			tabIndex={-1}
			data-size={props.size}
			data-empty={props.command === undefined ? `` : undefined}
			data-marked={props.marked ? `` : undefined}
			title={props.command?.off ?? props.command?.name}
			aria-label={props.label ?? props.command?.name}
			aria-keyshortcuts={keyShortcut(props.figure)}
			aria-pressed={props.command?.on}
			aria-disabled={props.disabled ? true : undefined}
			{...tilt}
			onMouseDown={(event) => {
				// The keys stay with the frame, not the tile.
				event.preventDefault()
			}}
			onClick={() => {
				props.onPress()
			}}
			onContextMenu={(event) => {
				if (props.onAsk === undefined) return
				event.preventDefault()
				props.onAsk()
			}}
		>
			<kbd>{props.figure}</kbd>
			{props.command?.icon === undefined ? null : (
				<tile-icon>
					<MetroIcon name={props.command.icon} />
				</tile-icon>
			)}
			<span>
				{props.say ?? props.command?.brief ?? props.command?.name ?? ``}
			</span>
		</button>
	)
}
