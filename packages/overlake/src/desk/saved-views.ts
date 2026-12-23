import type { ReadableToken } from "atom.io"

import type { Said } from "./desk.ts"
import type { DeskStore } from "./desk-store.ts"
import { ATOM_IO } from "./desk-store.ts"

/**
 * What can be narrowed by, and what each can be set to: `status` to `todo` or
 * `done`. The first of the options is no filter, and says so: `any`. Options
 * that come from the records are an atom or a selector.
 */
export type Facets<Name extends string = string> = Readonly<
	Record<Name, Said<readonly string[]>>
>

/** What each filter is set to. One that is set to nothing is not there. */
export type Filters<Name extends string = string> = Readonly<
	Partial<Record<Name, string>>
>

/** One filter, as `FilterLine` shows it. */
export type Facet = {
	name: string
	/** What it is set to: one of the options, and the first if it is not set. */
	value: string
	options: readonly string[]
}

/** The views of an application and their filters: see `savedViews`. */
export type SavedViews<
	View extends string = string,
	Name extends string = string,
> = ReturnType<typeof savedViews<View, Name>>

/**
 * An application's saved views, and the filters of each. A view is a set of
 * filters kept under a name; changed, they are that view's own, and are as
 * they were left when it is turned to again.
 *
 * `DeskFrame` takes this as it is: the views are its headers, and the filters
 * the line under them. What the filters let through is a selector of the
 * application's own, which reads `filters` and asks `passing`.
 */
export function savedViews<
	View extends string,
	Name extends string = never,
>(config: {
	key: string
	/** Each view, first to last, and what it begins narrowed to. */
	views: Readonly<Record<View, Filters<NoInfer<Name>>>>
	/** The one it opens at, if that is not the first. */
	first?: NoInfer<View>
	/** What each can be narrowed by: the same for all, or each its own. */
	facets?: Facets<Name> | ((view: View) => Facets<Name>)
	/** The filters stay as they are from one view to the next. */
	shared?: boolean
	/** The store they are in, if it is not atom.io's own. */
	store?: DeskStore | undefined
}) {
	const { key, views, shared = false, store = ATOM_IO } = config
	const { getState, resetState, setState } = store
	const names = Object.keys(views) as View[]
	const { first = names[0]! } = config
	const facetsOf = (view: View): Facets<Name> =>
		typeof config.facets === `function`
			? config.facets(view)
			: (config.facets ?? ({} as Facets<Name>))
	/** Whose filters a view has. */
	const filtersAre = (view: View): View => (shared ? first : view)

	const view = store.atom<View>({ key: `${key}View`, default: first })
	const filtersOf = store.atomFamily<Filters<Name>, View>({
		key: `${key}FiltersOf`,
		default: (of) => views[of],
	})
	const filters = store.selector<Filters<Name>>({
		key: `${key}Filters`,
		get: ({ get }) =>
			get(filtersOf, filtersAre(get(view) as View)) as Filters<Name>,
	})
	const facets = store.selector<Facet[]>({
		key: `${key}Facets`,
		get: ({ get }) => {
			const now = get(filters) as Filters
			return Object.entries<Said<readonly string[]>>(
				facetsOf(get(view) as View),
			).map(([name, said]) => {
				const options = Array.isArray(said)
					? (said as readonly string[])
					: get(said as ReadableToken<readonly string[]>)
				return { name, value: now[name] ?? options[0] ?? ``, options }
			})
		},
	})

	const turned = new Set<() => void>()
	const changed = new Set<() => void>()
	const narrow = (change: (now: Filters<Name>) => Filters<Name>): void => {
		setState(filtersOf, filtersAre(getState(view) as View), change)
		for (const then of changed) then()
	}

	return {
		names,
		/** The view in view. */
		view,
		/** The filters of the view in view, and of any view. */
		filters,
		filtersOf,
		/** The filters as they are shown. */
		facets,
		/** Turn to another view. */
		show: (next: View): void => {
			for (const then of turned) then()
			setState(view, next)
			for (const then of changed) then()
		},
		/** Set a filter. Set to the first of its options, it is off. */
		set: (name: Name, value: string): void => {
			const off = getState(facets).find((each) => each.name === name)
				?.options[0]
			narrow(
				({ [name]: _, ...others }) =>
					(value === off
						? others
						: { ...others, [name]: value }) as Filters<Name>,
			)
		},
		/** Take every filter off the view in view, its own as well. */
		clear: (): void => {
			narrow(() => ({}) as Filters<Name>)
		},
		/** Hear of another view, just before it is turned to. */
		onTurn: (then: () => void): void => {
			turned.add(then)
		},
		/** Hear that what is in view may be something else now. */
		onChange: (then: () => void): void => {
			changed.add(then)
		},
		/** Every view as it began, with one of them in view. */
		reset: (to: View = first): void => {
			for (const name of names) resetState(filtersOf, name)
			setState(view, to)
		},
	}
}

/**
 * A test of whether a record is let through by the filters that are set, from
 * a test for each. Those that are not set let everything through.
 *
 * ```ts
 * const passes = passing<Issue>(get(issueViews.filters), {
 * 	status: (issue, status) => issue.status === status,
 * 	label: (issue, label) => issue.labels.includes(label),
 * })
 * ```
 */
export function passing<Row>(
	filters: Filters,
	tests: Readonly<Record<string, (row: Row, value: string) => boolean>>,
): (row: Row) => boolean {
	const asked = Object.entries(filters).map(([name, value = ``]) => {
		const test = tests[name]
		if (test === undefined) {
			throw new Error(`There is no test for the filter "${name}".`)
		}
		return (row: Row) => test(row, value)
	})
	return (row) => asked.every((test) => test(row))
}
