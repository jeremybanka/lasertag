import type { SpaElement } from "@atom.io/spa"

import type { Command } from "../../src/foundations/index.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import { keyShortcut, titleOf } from "../../src/foundations/index.ts"
import { deskKey } from "./desk.ts"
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
export function HintPlate(props: {
	command: Command
	onPressed?: () => void
}): SpaElement {
	return (
		<button
			type="button"
			class={css.class}
			tabIndex={-1}
			title={titleOf(props.command)}
			aria-keyshortcuts={
				deskKey(props.command) === ``
					? undefined
					: keyShortcut(deskKey(props.command))
			}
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
			<kbd aria-hidden="true">{deskKey(props.command)}</kbd>
			<span>{props.command.label}</span>
		</button>
	)
}
