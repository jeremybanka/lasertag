import {
	atom,
	atomFamily,
	getState,
	selector,
	setState,
	transaction,
} from "atom.io"

import type { Facet } from "./FilterLine.tsx"

/** What a view can be narrowed by. The first option of each is no filter. */
export type Facets<Name extends string = string> = Readonly<
	Record<Name, readonly string[]>
>

/** The views of a template and their filters: see `savedViews`. */
export type SavedViews<
	View extends string = string,
	Name extends string = string,
> = ReturnType<typeof savedViews<View, Name>>

/**
 * A template's saved views, and the filters of each. A view is a set of
 * filters kept under a name; changed, they are that view's own, and are as
 * they were left when it is turned to again.
 *
 * Give the frame `names`, the view in view, and `show`; `ViewFilters` draws
 * the filters. What is in view is a selector of the template's own, which
 * reads `filters`.
 */
export function savedViews<View extends string, Name extends string>(config: {
	key: string
	/** Each view, first to last, and what it begins narrowed to. */
	views: Readonly<Record<View, Partial<Record<NoInfer<Name>, string>>>>
	/** What each can be narrowed by: the same for all, or each its own. */
	facets: Facets<Name> | ((view: View) => Facets<Name>)
	/** What is in view may be something else now. */
	onChange?: () => void
}) {
	type Filters = Record<Name, string>
	const { key, views } = config
	const names = Object.keys(views) as View[]
	const first = names[0]!
	const facetsOf = (of: View): Facets<Name> =>
		typeof config.facets === `function` ? config.facets(of) : config.facets
	const unfiltered = (of: View): Filters =>
		Object.fromEntries(
			Object.entries<readonly string[]>(facetsOf(of)).map(([name, options]) => [
				name,
				options[0] ?? `any`,
			]),
		) as Filters
	const saved = (of: View): Filters => ({ ...unfiltered(of), ...views[of] })

	const viewAtom = atom<View>({ key: `${key}View`, default: first })
	const filtersAtoms = atomFamily<Filters, View>({
		key: `${key}Filters`,
		default: saved,
	})
	const filtersSelector = selector<Filters>({
		key: `${key}ViewFilters`,
		get: ({ get }) => get(filtersAtoms, get(viewAtom) as View) as Filters,
	})
	const narrow = (change: (filters: Filters, of: View) => Filters): void => {
		const of = getState(viewAtom) as View
		setState(
			filtersAtoms,
			of,
			change(getState(filtersAtoms, of) as Filters, of),
		)
		config.onChange?.()
	}
	/** Every view as it began, with one of them in view. */
	const resetTransaction = transaction<(to?: View) => void>({
		key: `${key}ResetViews`,
		do: ({ reset, set }, to = first) => {
			for (const name of names) reset(filtersAtoms, name)
			set(viewAtom, to)
		},
	})
	const set = (name: Name, value: string): void => {
		narrow((now) => ({ ...now, [name]: value }))
	}

	return {
		names,
		/** The view in view. */
		view: viewAtom,
		/** The filters of the view in view, and of any view. */
		filters: filtersSelector,
		filtersOf: filtersAtoms,
		resetTransaction,
		show: (next: View): void => {
			setState(viewAtom, next)
			config.onChange?.()
		},
		set,
		/** Take every filter off the view in view, its own as well. */
		clear: (): void => {
			narrow((_, of) => unfiltered(of))
		},
		/** The filters as `FilterLine` draws them. */
		facets: (now: string, values: Readonly<Record<string, string>>): Facet[] =>
			Object.entries<readonly string[]>(facetsOf(now as View)).map(
				([name, options]) => ({
					name,
					value: values[name] ?? `any`,
					options,
					onChoose: (option) => {
						set(name as Name, option)
					},
				}),
			),
	}
}
