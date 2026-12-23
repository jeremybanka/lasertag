import type { ForwardableProps, SpaElement } from "@atom.io/spa"

import { ContextMenu } from "../ContextMenu.tsx"
import { FacetButton } from "./FacetButton.tsx"
import css from "./FilterLine.module.css"
import type { Facet } from "./saved-views.ts"

/**
 * The filters over a list, as a line of small type: each one is its name
 * and what it is set to, and a press on it offers the rest. Those that
 * narrow the list are in full ink; those left at "any" are soft, so the
 * line reads as a sentence about what is in view. With any set, `clear`
 * puts them all back.
 *
 * It is a pivot's quiet neighbor: the saved views above it are filters
 * kept under a name, and this line is how one is changed. `DeskFrame` draws
 * the one its views have.
 */
export function FilterLine(
	props: ForwardableProps<{
		facets: readonly Facet[]
		onChoose: (name: string, option: string) => void
		onClear?: () => void
	}>,
): SpaElement {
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
							props.onChoose(facet.name, option)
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
