import type { SpaElement } from "@atom.io/spa"

import { MetroIcon } from "../src/MetroIcon.tsx"
import css from "./BookPlate.module.css"
import type { Plate } from "./chapters.ts"

/** A drawing with the real components, whether it is right, and what to see. */
export function BookPlate(props: { plate: Plate; right: boolean }): SpaElement {
	return (
		<book-plate class={css.class}>
			<figure>
				<plate-ground>{props.plate.draw()}</plate-ground>
				<figcaption>
					<strong>
						<MetroIcon name={props.right ? `check` : `close`} />
						{props.right ? `well` : `badly`}
					</strong>
					<span>{props.plate.see}</span>
				</figcaption>
			</figure>
		</book-plate>
	)
}
