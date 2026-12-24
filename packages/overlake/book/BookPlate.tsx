import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { MetroIcon } from "../src/MetroIcon.tsx"
import css from "./BookPlate.module.css"
import type { Plate } from "./chapters.ts"
import { ExampleSwitch } from "./ExampleSwitch.tsx"
import { movingExampleAtom } from "./plate-state.ts"

/** A drawing with the real components, whether it is right, and what to see. */
export function BookPlate(props: {
	plate: Plate
	right: boolean
	/** What it goes by, for one that plays. */
	example: string
}): SpaElement {
	const getMoving = useGetter(movingExampleAtom)
	const skies = (): string | undefined =>
		props.plate.sky === undefined || getMoving() === props.example
			? undefined
			: `still`
	return (
		<book-plate class={css.class}>
			<figure>
				<plate-ground data-sky-windows={skies()}>
					{props.plate.draw()}
				</plate-ground>
				<figcaption>
					<strong>
						<MetroIcon name={props.right ? `check` : `close`} />
						{props.right ? `well` : `badly`}
					</strong>
					<span>{props.plate.see}</span>
					{props.plate.sky === `plays` ? (
						<ExampleSwitch example={props.example} />
					) : null}
				</figcaption>
			</figure>
		</book-plate>
	)
}
