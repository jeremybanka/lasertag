import type { SpaElement } from "@atom.io/spa"

import { LiveTile } from "../src/LiveTile.tsx"
import css from "./HoldTile.module.css"
import { useStep } from "./use-step.ts"

/** A live tile that waits, if it `holds`, while a pointer or the keys are on it. */
export function HoldTile(props: { holds: boolean }): SpaElement {
	const [isOn, setOn] = useStep()
	return (
		<hold-tile
			class={css.class}
			onPointerEnter={() => {
				setOn(1)
			}}
			onPointerLeave={() => {
				setOn(0)
			}}
			onFocusIn={() => {
				setOn(1)
			}}
			onFocusOut={() => {
				setOn(0)
			}}
		>
			<LiveTile
				size="wide"
				title="Messages"
				notification="2 new"
				message="Ana: are we still on for six? I can bring the prints."
				frozen={isOn() === 1 && props.holds}
			/>
		</hold-tile>
	)
}
