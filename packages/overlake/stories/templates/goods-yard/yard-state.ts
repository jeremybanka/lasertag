import {
	atom,
	getState,
	runTransaction,
	selector,
	setState,
	transaction,
} from "atom.io"

import { finder, findLine } from "../kit/find-line.ts"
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
		BOOKS[getState(yardViews.view)].keep()
	},
})

/** Words to find a record by, in whichever book is open. */
export const yardFind = findLine({
	key: `yard`,
	title: `find records`,
	placeholder: `a name, a number, a word`,
	group: `book`,
	onEnd: () => {
		BOOKS[getState(yardViews.view)].keep()
	},
})

/** Fewer than this many left, and a good is running low. */
export const LOW = 12

/** The shop, a book at a time: a change to one is no news to the others. */
const goodsAtom = atom<Good[]>({ key: `goods`, default: [] })
const customersAtom = atom<Customer[]>({ key: `customers`, default: [] })
export const ordersAtom = atom<Order[]>({ key: `orders`, default: [] })
export const reviewsAtom = atom<Review[]>({ key: `reviews`, default: [] })

/** Goods and customers by their ids: orders and reviews name them by those. */
export const goodByIdSelector = selector<ReadonlyMap<string, Good>>({
	key: `goodById`,
	get: ({ get }) => new Map(get(goodsAtom).map((good) => [good.id, good])),
})
export const customerByIdSelector = selector<ReadonlyMap<string, Customer>>({
	key: `customerById`,
	get: ({ get }) => new Map(get(customersAtom).map((each) => [each.id, each])),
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
	key: `spending`,
	get: ({ get }) => {
		const spending = new Map<string, { spent: number; orders: number }>()
		for (const order of get(ordersAtom)) {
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
	key: `shownOrders`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `orders`)
		const customers = get(customerByIdSelector)
		const found = finder(get(yardFind.text))
		return get(ordersAtom).filter((order) => {
			if (filters[`state`] !== `any` && order.state !== filters[`state`])
				return false
			const since = SINCE[filters[`since`] ?? ``]
			if (since !== undefined && order.ago > since) return false
			const over = OVER[filters[`total`] ?? ``]
			if (over !== undefined && order.total <= over) return false
			return found(`${order.id} ${customers.get(order.customer)?.name ?? ``}`)
		})
	},
})

const shownGoodsSelector = selector<Good[]>({
	key: `shownGoods`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `goods`)
		const found = finder(get(yardFind.text))
		return get(goodsAtom).filter((good) => {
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
	key: `shownCustomers`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `customers`)
		const spending = get(spendingSelector)
		const found = finder(get(yardFind.text))
		return get(customersAtom)
			.filter((customer) => {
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
	key: `shownReviews`,
	get: ({ get }) => {
		const filters = get(yardViews.filtersOf, `reviews`)
		const goods = get(goodByIdSelector)
		const found = finder(get(yardFind.text))
		return get(reviewsAtom).filter((review) => {
			if (filters[`state`] !== `any` && review.state !== filters[`state`])
				return false
			if (
				filters[`stars`] !== `any` &&
				String(review.stars) !== filters[`stars`]
			) {
				return false
			}
			return found(`${goods.get(review.good)?.name ?? ``} ${review.text}`)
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

/** Which record is open, in the book that is in view. */
export const openIdSelector = selector<string | undefined>({
	key: `openId`,
	get: ({ get }) => get(BOOKS[get(yardViews.view)].opened),
})
/** The order that is open among the orders, and the review among the reviews. */
export const openOrderSelector = selector<Order | undefined>({
	key: `openOrder`,
	get: ({ get }) => {
		const id = get(BOOKS.orders.opened)
		return get(ordersAtom).find((order) => order.id === id)
	},
})
export const openReviewSelector = selector<Review | undefined>({
	key: `openReview`,
	get: ({ get }) => {
		const id = get(BOOKS.reviews.opened)
		return get(reviewsAtom).find((review) => review.id === id)
	},
})

const resetYardTransaction = transaction<(view?: View) => void>({
	key: `resetYard`,
	do: ({ reset, run, set }, view) => {
		const { customers, goods, orders, reviews } = makeYard()
		set(customersAtom, customers)
		set(goodsAtom, goods)
		set(ordersAtom, orders)
		set(reviewsAtom, reviews)
		run(yardViews.resetTransaction)(view)
		reset(yardFind.state)
		reset(yardChoiceAtom)
	},
})
export function resetYard(view?: View): void {
	runTransaction(resetYardTransaction)(view)
	for (const book of Object.values(BOOKS)) book.reset()
}

/** Put orders in a state, and let go of them. */
const setOrdersTransaction = transaction<
	(ids: readonly string[], next: (state: OrderState) => OrderState) => void
>({
	key: `setOrders`,
	do: ({ set }, ids, next) => {
		set(ordersAtom, (orders) =>
			orders.map((order) =>
				ids.includes(order.id) ? { ...order, state: next(order.state) } : order,
			),
		)
		set(yardChoiceAtom, undefined)
		set(BOOKS.orders.picked, [])
	},
})
export function setOrderState(ids: readonly string[], state: OrderState): void {
	runTransaction(setOrdersTransaction)(ids, () => state)
}
/** Move orders on: what is ordered is shipped, and what is shipped arrives. */
export function moveOrdersOn(ids: readonly string[]): void {
	runTransaction(setOrdersTransaction)(ids, (state) =>
		state === `ordered` ? `shipped` : state === `shipped` ? `delivered` : state,
	)
}

const setReviewsTransaction = transaction<
	(ids: readonly string[], state: ReviewState) => void
>({
	key: `setReviews`,
	do: ({ set }, ids, state) => {
		set(reviewsAtom, (reviews) =>
			reviews.map((review) =>
				ids.includes(review.id) ? { ...review, state } : review,
			),
		)
		set(BOOKS.reviews.picked, [])
	},
})
export function setReviewState(
	ids: readonly string[],
	state: ReviewState,
): void {
	runTransaction(setReviewsTransaction)(ids, state)
}

export function saveGood(good: Good): void {
	setState(goodsAtom, (goods) =>
		goods.map((each) => (each.id === good.id ? good : each)),
	)
}
