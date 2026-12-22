import type { SpaElement } from "@atom.io/spa"

import type { Hotbar } from "../foundations/index.ts"
import { HOTBAR_KEYS, titleOf, whyOff } from "../foundations/index.ts"
import { SkyWindow } from "../SkyWindow.tsx"
import { CommandTile } from "./CommandTile.tsx"
import type { BarCommand } from "./command-keys.ts"
import css from "./ShiftHotbar.module.css"

/**
 * The hotbar's other ten slots, which stand on the bar for as long as Shift
 * is held. All ten are there, held or not, since a row that comes when it is
 * called has to say what there is to call.
 *
 * It is a feathered turnstile cut very short: each slot turns up from the
 * bar's edge a moment after the one before it, and they go down the same way.
 * Each has its own piece of the sky, so it turns as one thing. Let go halfway
 * and it goes back from where it is.
 */
export function ShiftHotbar(props: {
	up: boolean
	hotbar: Hotbar
	commands: readonly BarCommand[]
	onRun: (command: BarCommand) => void
	onAsk: (command: BarCommand) => void
}): SpaElement {
	/** What each figure has with Shift. The lists are read once for them all. */
	const slots = (): (BarCommand | undefined)[] => {
		const { hotbar, commands } = props
		return HOTBAR_KEYS.map((_, index) => {
			const id = hotbar[index + HOTBAR_KEYS.length]
			return commands.find((command) => command.id === id)
		})
	}
	return (
		<shift-hotbar
			class={css.class}
			role="group"
			aria-label="Pinned, with Shift"
			data-up={props.up ? `` : undefined}
		>
			{slots().map((command, index) => {
				const figure = HOTBAR_KEYS[index]!
				return (
					<shift-slot key={figure} style={{ "--slot": String(index) }}>
						<SkyWindow />
						<CommandTile
							size="bar"
							figure={figure}
							shifted
							command={command}
							label={
								command === undefined
									? `shift ${figure}: nothing pinned`
									: titleOf(command)
							}
							disabled={command === undefined || whyOff(command) !== undefined}
							onPress={() => {
								if (command !== undefined) props.onRun(command)
							}}
							onAsk={() => {
								if (command !== undefined) props.onAsk(command)
							}}
						/>
					</shift-slot>
				)
			})}
		</shift-hotbar>
	)
}
