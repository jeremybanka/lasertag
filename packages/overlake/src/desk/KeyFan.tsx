import type { SpaElement } from "@atom.io/spa"

import type { HintLayout } from "./hint-placement.ts"
import { HINT_PLATE } from "./hint-placement.ts"
import { HintPlate } from "./HintPlate.tsx"
import type { Command } from "../foundations/index.ts"
import css from "./KeyFan.module.css"

/**
 * What can be done where the pointer is, sprung out from the pointer: the
 * first at three o'clock and the rest clockwise to six. The plates only ever
 * go below the pointer and to its right; `placeHints` says where, and near
 * an edge it changes their shape instead of turning them around.
 *
 * This is for a target big enough to be inside of, like a canvas, where the
 * pointer is the only thing that says which part of it is meant. Anything
 * smaller has an edge of its own to hang an action rail from, and should.
 *
 * `x` and `y` are where the pointer is, measured from whatever this is
 * positioned in.
 */
export function KeyFan(props: {
	open: boolean
	x: number
	y: number
	layout: HintLayout | undefined
	commands: readonly Command[]
	label: string
}): SpaElement {
	const form = (): `compact` | `full` => props.layout?.form ?? `full`
	const size = (): { width: number; height: number } =>
		props.layout?.size ?? HINT_PLATE.full
	const at = (index: number): { x: number; y: number } =>
		props.layout?.plates[index] ?? { x: 0, y: 0 }
	return (
		<key-fan
			class={css.class}
			role="group"
			aria-label={props.label}
			data-open={props.open ? `` : undefined}
			data-form={form()}
			data-shape={props.layout?.shape}
			style={{
				"--fan-x": `${props.x}px`,
				"--fan-y": `${props.y}px`,
				"--hint-width": `${size().width}px`,
				"--hint-height": `${size().height}px`,
			}}
		>
			{props.commands.map((command, index) => (
				<fan-slot
					key={command.id}
					style={{
						"--x": `${at(index).x}px`,
						"--y": `${at(index).y}px`,
						"--order": index,
					}}
				>
					<HintPlate command={command} />
				</fan-slot>
			))}
		</key-fan>
	)
}
