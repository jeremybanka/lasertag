import type { SpaElement } from "@atom.io/spa"

import type { Hotbar } from "../../../src/foundations/index.ts"
import { HOTBAR_KEYS, titleOf, whyOff } from "../../../src/foundations/index.ts"
import { SkyWindow } from "../../../src/SkyWindow.tsx"
import { CommandTile } from "./CommandTile.tsx"
import type { FrameCommand } from "./frame-state.ts"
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
	commands: readonly FrameCommand[]
	onRun: (command: FrameCommand) => void
	onAsk: (command: FrameCommand) => void
}): SpaElement {
	const held = (index: number): FrameCommand | undefined => {
		const id = props.hotbar[index + HOTBAR_KEYS.length]
		return props.commands.find((command) => command.id === id)
	}
	return (
		<shift-hotbar
			class={css.class}
			role="group"
			aria-label="Pinned, with Shift"
			data-up={props.up ? `` : undefined}
		>
			{HOTBAR_KEYS.map((figure, index) => {
				const command = held(index)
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
