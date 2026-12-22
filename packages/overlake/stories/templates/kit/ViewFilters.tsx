import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { FilterLine } from "./FilterLine.tsx"
import type { SavedViews } from "./saved-views.ts"

/** The filters of whichever saved view is in view, as a line of words. */
export function ViewFilters<View extends string, Name extends string>(props: {
	of: SavedViews<View, Name>
}): SpaElement {
	const { of } = props
	const getView = useGetter(of.view)
	const getFilters = useGetter(of.filters)
	return (
		<FilterLine
			facets={of.facets(getView(), getFilters() as Record<Name, string>)}
			onClear={of.clear}
		/>
	)
}
