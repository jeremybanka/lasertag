import { atom, getState, selector, setState } from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
import type { RecordList } from "../../../src/desk/record-list.ts"
import { recordList } from "../../../src/desk/record-list.ts"
import type { Facets } from "../kit/saved-views.ts"
import { savedViews } from "../kit/saved-views.ts"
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

export type View = `customers` | `goods` | `orders` | `reviews`

const FACETS: Record<View, Facets> = {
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

/** The shop's four books, each a pivot item with its own filters. */
export const yardViews = savedViews<View, string>({
	key: `yard`,
	views: { orders: {}, goods: {}, customers: {}, reviews: {} },
	facets: (view) => FACETS[view],
	onChange: () => {
		bookInView().keep()
	},
})

/** Words to find a record by, in whichever book is open. */
export const yardFind = findLine({
	key: `yard`,
	title: `find records`,
	placeholder: `a name, a number, a word`,
	group: `book`,
	onEnd: () => {
		bookInView().keep()
	},
})

/** Fewer than this many left, and a good is running low. */
export const LOW = 12

export const yardAtom = atom<Yard>({
	key: `yard`,
	default: { goods: [], customers: [], orders: [], reviews: [] },
})

/** What the bar is asking about: an order's state, for some orders. */
export const yardChoiceAtom = atom<readonly string[] | undefined>({
	key: `yardChoice`,
	default: undefined,
})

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

const shownOrdersSelector = selector<Order[]>({
	key: `yardShownOrders`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `orders`)
		const yard = get(yardAtom)
		const found = finder(get(yardFind.text))
		return yard.orders.filter((order) => {
			if (filters[`state`] !== `any` && order.state !== filters[`state`])
				return false
			const since = SINCE[filters[`since`] ?? ``]
			if (since !== undefined && order.ago > since) return false
			const over = OVER[filters[`total`] ?? ``]
			if (over !== undefined && order.total <= over) return false
			const name =
				yard.customers.find((each) => each.id === order.customer)?.name ?? ``
			return found(`${order.id} ${name}`)
		})
	},
})

const shownGoodsSelector = selector<Good[]>({
	key: `yardShownGoods`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `goods`)
		const found = finder(get(yardFind.text))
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
			return found(`${good.id} ${good.name}`)
		})
	},
})

const shownCustomersSelector = selector<Customer[]>({
	key: `yardShownCustomers`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `customers`)
		const spending = get(spendingSelector)
		const found = finder(get(yardFind.text))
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
				return found(`${customer.name} ${customer.town}`)
			})
			.sort(
				(a, b) =>
					(spending.get(b.id)?.spent ?? 0) - (spending.get(a.id)?.spent ?? 0),
			)
	},
})

const shownReviewsSelector = selector<Review[]>({
	key: `yardShownReviews`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `reviews`)
		const yard = get(yardAtom)
		const found = finder(get(yardFind.text))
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
			return found(`${good} ${review.text}`)
		})
	},
})

/** The four books: each keeps its own cursor, open record and selection. */
export const BOOKS = {
	orders: recordList<Order>({ key: `yardOrders`, shown: shownOrdersSelector }),
	goods: recordList<Good>({ key: `yardGoods`, shown: shownGoodsSelector }),
	customers: recordList<Customer>({
		key: `yardCustomers`,
		shown: shownCustomersSelector,
	}),
	reviews: recordList<Review>({
		key: `yardReviews`,
		shown: shownReviewsSelector,
	}),
}

function bookInView(): RecordList {
	return BOOKS[getState(yardViews.view)]
}

export function resetYard(view?: View): void {
	setState(yardAtom, makeYard())
	yardViews.reset(view)
	yardFind.reset()
	for (const book of Object.values(BOOKS)) book.reset()
	setState(yardChoiceAtom, undefined)
}

export function setOrderState(ids: readonly string[], state: OrderState): void {
	setState(yardAtom, (yard) => ({
		...yard,
		orders: yard.orders.map((order) =>
			ids.includes(order.id) ? { ...order, state } : order,
		),
	}))
	BOOKS.orders.letGo()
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
	BOOKS.reviews.letGo()
}

export function saveGood(good: Good): void {
	setState(yardAtom, (yard) => ({
		...yard,
		goods: yard.goods.map((each) => (each.id === good.id ? good : each)),
	}))
}
