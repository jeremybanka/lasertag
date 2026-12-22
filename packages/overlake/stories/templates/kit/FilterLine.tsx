import type { SpaElement } from "@atom.io/spa"

import { ContextMenu } from "../../../src/ContextMenu.tsx"
import { FacetButton } from "./FacetButton.tsx"
import css from "./FilterLine.module.css"

/** One thing a list can be narrowed by, and what it is narrowed to. */
export type Facet = {
	name: string
	/** What is chosen now. The first of `options` is "any": no filter. */
	value: string
	options: readonly string[]
	onChoose: (option: string) => void
}

/**
 * The filters over a list, as a line of small type: each one is its name
 * and what it is set to, and a press on it offers the rest. Those that
 * narrow the list are in full ink; those left at "any" are soft, so the
 * line reads as a sentence about what is in view. With any set, `clear`
 * puts them all back.
 *
 * It is a pivot's quiet neighbor: the saved views above it are filters
 * kept under a name, and this line is how one is changed.
 */
export function FilterLine(props: {
	facets: readonly Facet[]
	onClear?: () => void
}): SpaElement {
	const narrowed = (): boolean =>
		props.facets.some((facet) => facet.value !== facet.options[0])
	return (
		<filter-line class={css.class} role="group" aria-label="Filters">
			{props.facets.map((facet) => (
				<ContextMenu
					key={facet.name}
					trigger="press"
					items={facet.options.map((option) => ({
						label: option,
						onSelect: () => {
							facet.onChoose(option)
						},
					}))}
				>
					<FacetButton
						name={facet.name}
						value={facet.value}
						set={facet.value !== facet.options[0]}
					/>
				</ContextMenu>
			))}
			{narrowed() && props.onClear !== undefined ? (
				<button
					type="button"
					onClick={() => {
						props.onClear?.()
					}}
				>
					clear
				</button>
			) : null}
		</filter-line>
	)
}
