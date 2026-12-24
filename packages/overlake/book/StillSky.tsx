import type { Children, SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { ExampleSwitch } from "./ExampleSwitch.tsx"
import { movingExampleAtom } from "./plate-state.ts"
import css from "./StillSky.module.css"

/** Skylights that hold still, unless this is an `example` and it is playing. */
export function StillSky(props: {
	example?: string
	children?: Children
}): SpaElement {
	const getMoving = useGetter(movingExampleAtom)
	const isMoving = (): boolean =>
		props.example !== undefined && getMoving() === props.example
	return (
		<still-sky class={css.class} data-sky-windows={isMoving() ? `` : `still`}>
			{props.children}
			{props.example === undefined ? null : (
				<ExampleSwitch example={props.example} />
			)}
		</still-sky>
	)
}
