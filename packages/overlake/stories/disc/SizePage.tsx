import type { Children, SpaElement } from "@atom.io/spa"

import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import css from "./SizePage.module.css"

/**
 * The page the workbench is shown on at its sizes: a ground with its grain,
 * the page's gutter all round, and the frames set out along it. With `sizes`
 * it has their names across the top, to choose one by.
 */
export function SizePage(props: {
	sizes?: string[]
	chosen?: number
	onChoose?: (index: number) => void
	children?: Children
}): SpaElement {
	return (
		<size-page class={css.class}>
			<NoiseGrain />
			{props.sizes ? (
				<nav aria-label="Sizes">
					{props.sizes.map((name, index) => (
						<button
							key={name}
							type="button"
							aria-pressed={index === props.chosen}
							onClick={() => {
								props.onChoose?.(index)
							}}
						>
							{name}
						</button>
					))}
				</nav>
			) : null}
			<page-frames>{props.children}</page-frames>
		</size-page>
	)
}
