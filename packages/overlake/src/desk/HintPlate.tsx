import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import type { Command } from "../foundations/index.ts"
import { SkyWindow } from "../SkyWindow.tsx"
import { commandKeys, keyShortcut, titleOf } from "../foundations/index.ts"
import css from "./HintPlate.module.css"

/**
 * One hint: a key, and the word for what it does. It is a button as well:
 * pressed, it does what the key does.
 *
 * It is a hint first and a button second. The key works whether or not the
 * plate is showing, so the plate teaches the key and then is not needed.
 * Whatever lays plates out may cut them down to the key alone, by setting
 * `--hint-label-display` to `none`.
 *
 * The keys stay where they were when it is pressed, as everywhere on the
 * desk, and it is not a stop for Tab, which on the desk asks for the hints.
 * Its name is its word; its key is said as a shortcut. `onPressed` hears it
 * once the command has run.
 */
export function HintPlate(
	props: ForwardableProps<{
		command: Command
		onPressed?: () => void
	}>,
): SpaElement {
	const key = (): string => commandKeys(props.command)[0] ?? ``
	return (
		<hint-plate class={css.class}>
			<button
				type="button"
				tabIndex={-1}
				title={titleOf(props.command)}
				aria-keyshortcuts={key() === `` ? undefined : keyShortcut(key())}
				onMouseDown={(event) => {
					event.preventDefault()
				}}
				onClick={(event) => {
					event.stopPropagation()
					props.command.run()
					props.onPressed?.()
				}}
			>
				<plate-sky>
					<SkyWindow depth="type" />
				</plate-sky>
				<kbd aria-hidden="true">{key()}</kbd>
				<span>{props.command.label}</span>
			</button>
		</hint-plate>
	)
}
