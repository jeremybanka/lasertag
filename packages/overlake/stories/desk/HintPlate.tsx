import type { SpaElement } from "@atom.io/spa"

import type { DeskCommand } from "./desk-state.ts"
import css from "./HintPlate.module.css"

/**
 * One hint: a key, and the word for what it does.
 *
 * It is a hint first and a button second. The key works whether or not the
 * plate is showing, so the plate teaches the key and then is not needed.
 * Whatever lays plates out may cut them down to the key alone, by setting
 * `--hint-label-display` to `none`.
 */
export function HintPlate(props: { command: DeskCommand }): SpaElement {
	return (
		<hint-plate
			class={css.class}
			role="menuitem"
			aria-label={props.command.label}
			title={props.command.label}
			onClick={(event) => {
				event.stopPropagation()
				props.command.run()
			}}
		>
			<kbd>{props.command.key}</kbd>
			<span>{props.command.label}</span>
		</hint-plate>
	)
}
