import type { SpaElement } from "@atom.io/spa"

import { SkyWindow } from "../../src/SkyWindow.tsx"
import type { DeskCommand } from "./desk-state.ts"
import css from "./HintPlate.module.css"

/** A command's key as `aria-keyshortcuts` writes it: `shift z` is `Shift+Z`. */
function shortcut(key: string): string | undefined {
	if (key === ``) return undefined
	return key
		.split(` `)
		.map((part) =>
			part === `shift`
				? `Shift`
				: part === `space`
					? `Space`
					: part.length === 1
						? part.toUpperCase()
						: part,
		)
		.join(`+`)
}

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
	command: DeskCommand
	onPressed?: () => void
}): SpaElement {
	return (
		<button
			type="button"
			class={css.class}
			tabIndex={-1}
			title={props.command.label}
			aria-keyshortcuts={shortcut(props.command.key)}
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
			<kbd aria-hidden="true">{props.command.key}</kbd>
			<span>{props.command.label}</span>
		</button>
	)
}
