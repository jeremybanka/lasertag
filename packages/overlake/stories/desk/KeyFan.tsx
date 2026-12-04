import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { deskHintAtom, ROW_COMMANDS } from "./desk-state.ts"
import { HINT_PLATE } from "./hint-placement.ts"
import { HintPlate } from "./HintPlate.tsx"
import css from "./KeyFan.module.css"

/**
 * What can be done to the row under the pointer, sprung out from the
 * pointer: the first at three o'clock and the rest clockwise to six. The
 * plates only ever go below the pointer and to its right; `placeHints` says
 * where, and near an edge it changes their shape instead of turning them
 * around.
 *
 * They spring out when the pointer rests on a row, and on a right-click.
 */
export function KeyFan(): SpaElement {
	const getHint = useGetter(deskHintAtom)
	const form = (): `compact` | `full` => getHint().layout?.form ?? `full`
	const at = (index: number): { x: number; y: number } =>
		getHint().layout?.plates[index] ?? { x: 0, y: 0 }
	return (
		<key-fan
			class={css.class}
			role="menu"
			aria-label="Do to this row"
			data-open={getHint().surface === `fan` ? `` : undefined}
			data-form={form()}
			data-shape={getHint().layout?.shape}
			style={`--fan-x: ${getHint().x}px; --fan-y: ${getHint().y}px; --hint-width: ${HINT_PLATE[form()].width}px; --hint-height: ${HINT_PLATE[form()].height}px`}
		>
			{ROW_COMMANDS.map((command, index) => (
				<fan-slot
					key={command.key}
					style={`--x: ${at(index).x}px; --y: ${at(index).y}px; --order: ${index}`}
				>
					<HintPlate command={command} />
				</fan-slot>
			))}
		</key-fan>
	)
}
