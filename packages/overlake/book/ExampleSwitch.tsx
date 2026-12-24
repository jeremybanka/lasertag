import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"

import { IconButton } from "../src/IconButton.tsx"
import css from "./ExampleSwitch.module.css"
import { movingExampleAtom } from "./plate-state.ts"

/** Sets the sky in one example going, and stops whichever was going before. */
export function ExampleSwitch(props: { example: string }): SpaElement {
	const getMoving = useGetter(movingExampleAtom)
	const setMoving = useSetter(movingExampleAtom)
	const isMoving = (): boolean => getMoving() === props.example
	return (
		<example-switch class={css.class}>
			<IconButton
				icon={isMoving() ? `pause` : `play`}
				label={isMoving() ? `pause` : `play`}
				onClick={() => {
					setMoving(isMoving() ? undefined : props.example)
				}}
			/>
		</example-switch>
	)
}
