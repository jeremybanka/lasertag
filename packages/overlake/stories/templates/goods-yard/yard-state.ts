import { atom, atomFamily, getState, selector, setState } from "atom.io"

import type {
	Customer,
	Good,
	Order,
	OrderState,
	Review,
	ReviewState,
	Yard,
} from "./yard-data.ts"
import {
	GROUPS,
	KINDS,
	makeYard,
	ORDER_STATES,
	REVIEW_STATES,
} from "./yard-data.ts"

/** The shop's four books, each a pivot item with its own filters. */
export const VIEWS = [`orders`, `goods`, `customers`, `reviews`] as const
export type View = (typeof VIEWS)[number]

export const FACETS: Record<View, Record<string, readonly string[]>> = {
	orders: {
		state: [`any`, ...ORDER_STATES],
		since: [`any`, `today`, `7 days`, `30 days`],
		total: [`any`, `over €50`, `over €150`],
	},
	goods: {
		kind: [`any`, ...KINDS],
		stock: [`any`, `low`, `none`],
	},
	customers: {
		group: [`any`, ...GROUPS],
		spent: [`any`, `over €100`, `over €300`],
	},
	reviews: {
		state: [`any`, ...REVIEW_STATES],
		stars: [`any`, `5`, `4`, `3`, `2`, `1`],
	},
}

/** Fewer than this many left, and a good is running low. */
export const LOW = 12

export const yardAtom = atom<Yard>({
	key: `yard`,
	default: { goods: [], customers: [], orders: [], reviews: [] },
})

export const yardViewAtom = atom<View>({ key: `yardView`, default: `orders` })

const yardFiltersAtoms = atomFamily<Record<string, string>, View>({
	key: `yardFilters`,
	default: (view) =>
		Object.fromEntries(
			Object.entries(FACETS[view]).map(([name, options]) => [
				name,
				options[0] ?? `any`,
			]),
		),
})

export const viewFiltersSelector = selector<Record<string, string>>({
	key: `yardViewFilters`,
	get: ({ get }) => get(yardFiltersAtoms, get(yardViewAtom)),
})

export type Cursor = { id: string | undefined; by: `keys` | `pointer` }

const yardCursorAtoms = atomFamily<Cursor, View>({
	key: `yardCursor`,
	default: { id: undefined, by: `keys` },
})
const yardOpenAtoms = atomFamily<string | undefined, View>({
	key: `yardOpen`,
	default: undefined,
})
const yardSelectionAtoms = atomFamily<string[], View>({
	key: `yardSelection`,
	default: [],
})

export const viewCursorSelector = selector<Cursor>({
	key: `yardViewCursor`,
	get: ({ get }) => get(yardCursorAtoms, get(yardViewAtom)),
})
export const viewOpenSelector = selector<string | undefined>({
	key: `yardViewOpen`,
	get: ({ get }) => get(yardOpenAtoms, get(yardViewAtom)),
})
export const viewSelectionSelector = selector<readonly string[]>({
	key: `yardViewSelection`,
	get: ({ get }) => get(yardSelectionAtoms, get(yardViewAtom)),
})

/** Words typed in the bar to find a record by, in whichever book is open. */
export const yardFindAtom = atom<{
	open: boolean
	typing: string
	kept: string
}>({
	key: `yardFind`,
	default: { open: false, typing: ``, kept: `` },
})

/** What the bar is asking about: an order's state, for some orders. */
export const yardChoiceAtom = atom<readonly string[] | undefined>({
	key: `yardChoice`,
	default: undefined,
})

function wordsOf(): string[] {
	const find = getState(yardFindAtom)
	return (find.open ? find.typing : find.kept)
		.toLowerCase()
		.split(/\s+/)
		.filter(Boolean)
}

/** How much each customer has spent, in cents, and how many orders. */
export const spendingSelector = selector<
	Map<string, { spent: number; orders: number }>
>({
	key: `yardSpending`,
	get: ({ get }) => {
		const spending = new Map<string, { spent: number; orders: number }>()
		for (const order of get(yardAtom).orders) {
			if (order.state === `cancelled`) continue
			const now = spending.get(order.customer) ?? { spent: 0, orders: 0 }
			spending.set(order.customer, {
				spent: now.spent + order.total,
				orders: now.orders + 1,
			})
		}
		return spending
	},
})

const SINCE: Record<string, number> = { today: 0, "7 days": 6, "30 days": 29 }
const OVER: Record<string, number> = {
	"over €50": 5000,
	"over €150": 15_000,
	"over €100": 10_000,
	"over €300": 30_000,
}

export const shownOrdersSelector = selector<Order[]>({
	key: `yardShownOrders`,
	get: ({ get }) => {
		const filters = get(yardFiltersAtoms, `orders`)
		const yard = get(yardAtom)
		get(yardFindAtom)
		const words = wordsOf()
		return yard.orders.filter((order) => {
			if (filters[`state`] !== `any` && order.state !== filters[`state`])
				return false
			const since = SINCE[filters[`since`] ?? ``]
			if (since !== undefined && order.ago > since) return false
			const over = OVER[filters[`total`] ?? ``]
			if (over !== undefined && order.total <= over) return false
			const name =
				yard.customers.find((each) => each.id === order.customer)?.name ?? ``
			const said = `${order.id} ${name}`.toLowerCase()
			return words.every((word) => said.includes(word))
		})
	},
})

export const shownGoodsSelector = selector<Good[]>({
	key: `yardShownGoods`,
	get: ({ get }) => {
		const filters = get(yardFiltersAtoms, `goods`)
		get(yardFindAtom)
		const words = wordsOf()
		return get(yardAtom).goods.filter((good) => {
			if (filters[`kind`] !== `any` && good.kind !== filters[`kind`])
				return false
			if (
				filters[`stock`] === `low` &&
				(good.stock === 0 || good.stock >= LOW)
			) {
				return false
			}
			if (filters[`stock`] === `none` && good.stock !== 0) return false
			const said = `${good.id} ${good.name}`.toLowerCase()
			return words.every((word) => said.includes(word))
		})
	},
})

export const shownCustomersSelector = selector<Customer[]>({
	key: `yardShownCustomers`,
	get: ({ get }) => {
		const filters = get(yardFiltersAtoms, `customers`)
		const spending = get(spendingSelector)
		get(yardFindAtom)
		const words = wordsOf()
		return get(yardAtom)
			.customers.filter((customer) => {
				if (filters[`group`] !== `any` && customer.group !== filters[`group`]) {
					return false
				}
				const over = OVER[filters[`spent`] ?? ``]
				if (
					over !== undefined &&
					(spending.get(customer.id)?.spent ?? 0) <= over
				) {
					return false
				}
				const said = `${customer.name} ${customer.town}`.toLowerCase()
				return words.every((word) => said.includes(word))
			})
			.sort(
				(a, b) =>
					(spending.get(b.id)?.spent ?? 0) - (spending.get(a.id)?.spent ?? 0),
			)
	},
})

export const shownReviewsSelector = selector<Review[]>({
	key: `yardShownReviews`,
	get: ({ get }) => {
		const filters = get(yardFiltersAtoms, `reviews`)
		const yard = get(yardAtom)
		get(yardFindAtom)
		const words = wordsOf()
		return yard.reviews.filter((review) => {
			if (filters[`state`] !== `any` && review.state !== filters[`state`])
				return false
			if (
				filters[`stars`] !== `any` &&
				String(review.stars) !== filters[`stars`]
			) {
				return false
			}
			const good =
				yard.goods.find((each) => each.id === review.good)?.name ?? ``
			const said = `${good} ${review.text}`.toLowerCase()
			return words.every((word) => said.includes(word))
		})
	},
})

/** The ids of the records in view, in the order the cursor walks them. */
function shownIds(view: View): string[] {
	switch (view) {
		case `orders`:
			return getState(shownOrdersSelector).map((order) => order.id)
		case `goods`:
			return getState(shownGoodsSelector).map((good) => good.id)
		case `customers`:
			return getState(shownCustomersSelector).map((customer) => customer.id)
		case `reviews`:
			return getState(shownReviewsSelector).map((review) => review.id)
	}
}

export function resetYard(view: View = `orders`): void {
	setState(yardAtom, makeYard())
	setState(yardViewAtom, view)
	for (const each of VIEWS) {
		setState(
			yardFiltersAtoms,
			each,
			Object.fromEntries(
				Object.entries(FACETS[each]).map(([name, options]) => [
					name,
					options[0] ?? `any`,
				]),
			),
		)
		setState(yardCursorAtoms, each, { id: shownIds(each)[0], by: `keys` })
		setState(yardOpenAtoms, each, undefined)
		setState(yardSelectionAtoms, each, [])
	}
	setState(yardFindAtom, { open: false, typing: ``, kept: `` })
	setState(yardChoiceAtom, undefined)
}

export function setFacet(name: string, value: string): void {
	const view = getState(yardViewAtom)
	setState(yardFiltersAtoms, view, (now) => ({ ...now, [name]: value }))
}

export function clearFilters(): void {
	const view = getState(yardViewAtom)
	setState(
		yardFiltersAtoms,
		view,
		Object.fromEntries(
			Object.entries(FACETS[view]).map(([name, options]) => [
				name,
				options[0] ?? `any`,
			]),
		),
	)
}

export function turnView(step: number): void {
	const at = VIEWS.indexOf(getState(yardViewAtom))
	setState(
		yardViewAtom,
		VIEWS[(at + step + VIEWS.length) % VIEWS.length] ?? `orders`,
	)
}

export function pointAt(id: string): void {
	setState(yardCursorAtoms, getState(yardViewAtom), { id, by: `pointer` })
}

export function stepCursor(step: number): void {
	const view = getState(yardViewAtom)
	const ids = shownIds(view)
	if (ids.length === 0) return
	const at = ids.indexOf(getState(yardCursorAtoms, view).id ?? ``)
	const id =
		ids[Math.max(0, Math.min(ids.length - 1, (at === -1 ? 0 : at) + step))]
	setState(yardCursorAtoms, view, { id, by: `keys` })
	if (getState(yardOpenAtoms, view) !== undefined)
		setState(yardOpenAtoms, view, id)
}

export function openRecord(id: string | undefined): void {
	setState(yardOpenAtoms, getState(yardViewAtom), (open) =>
		id === undefined || open === id ? undefined : id,
	)
}

export function toggleSelected(id: string): void {
	setState(yardSelectionAtoms, getState(yardViewAtom), (now) =>
		now.includes(id) ? now.filter((each) => each !== id) : [...now, id],
	)
}

export function letGo(): void {
	setState(yardSelectionAtoms, getState(yardViewAtom), [])
}

/** The selection, or else the cursor's record, of the book in view. */
export function actedOn(): string[] {
	const view = getState(yardViewAtom)
	const selected = getState(yardSelectionAtoms, view)
	if (selected.length > 0) return [...selected]
	const id = getState(yardCursorAtoms, view).id
	return id === undefined ? [] : [id]
}

export function setOrderState(ids: readonly string[], state: OrderState): void {
	setState(yardAtom, (yard) => ({
		...yard,
		orders: yard.orders.map((order) =>
			ids.includes(order.id) ? { ...order, state } : order,
		),
	}))
	setState(yardSelectionAtoms, `orders`, [])
}

export function setReviewState(
	ids: readonly string[],
	state: ReviewState,
): void {
	setState(yardAtom, (yard) => ({
		...yard,
		reviews: yard.reviews.map((review) =>
			ids.includes(review.id) ? { ...review, state } : review,
		),
	}))
	setState(yardSelectionAtoms, `reviews`, [])
}

export function saveGood(good: Good): void {
	setState(yardAtom, (yard) => ({
		...yard,
		goods: yard.goods.map((each) => (each.id === good.id ? good : each)),
	}))
}
