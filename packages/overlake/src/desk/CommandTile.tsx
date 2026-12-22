import type { SpaElement } from "@atom.io/spa"

import { keyShortcut, titleOf, whyOff } from "../foundations/index.ts"
import { MetroIcon } from "../MetroIcon.tsx"
import { tilt } from "../tilt.ts"
import css from "./CommandTile.module.css"
import type { BarCommand } from "./command-keys.ts"

/**
 * A command pinned to a figure, in one of two places.
 *
 * Along the bar, where a press does the command, it is a segment of the bar
 * and not a tile on it: the same sky, cut off from its neighbors by a line of
 * the page. Its icon is in the middle and its figure, tiny, at the lower
 * left. A command with no icon has its word in the middle instead.
 *
 * In the pad a command is pinned from, where a press puts it there, it is a
 * tile: the figure in one corner, its icon in the other, and its word along
 * the bottom. With nothing pinned, it is the outline of a tile.
 */
export function CommandTile(props: {
	/** The key that is the same as pressing it. */
	figure: string
	/** Whether it is Shift and that key. */
	shifted?: boolean | undefined
	command: BarCommand | undefined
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
	const said = (): string | undefined =>
		props.command === undefined ? undefined : titleOf(props.command)
	return (
		<command-tile class={css.class}>
			<button
				type="button"
				tabIndex={-1}
				data-size={props.size}
				data-empty={props.command === undefined ? `` : undefined}
				data-marked={props.marked ? `` : undefined}
				title={
					(props.command === undefined ? undefined : whyOff(props.command)) ??
					said() ??
					props.label
				}
				aria-label={props.label ?? said()}
				aria-keyshortcuts={keyShortcut(
					props.shifted ? `shift ${props.figure}` : props.figure,
				)}
				aria-pressed={props.command?.on}
				aria-disabled={props.disabled ? true : undefined}
				{...(props.size === `pad` ? tilt : {})}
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
				{props.size === `bar` && props.command?.icon !== undefined ? null : (
					<span>{props.say ?? props.command?.label ?? ``}</span>
				)}
			</button>
		</command-tile>
	)
}
