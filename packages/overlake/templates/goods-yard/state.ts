import { atom, runTransaction, selector, setState, transaction } from "atom.io"
import type { Facets } from "overlake/desk"
import {
	deedLog,
	finder,
	findLine,
	passing,
	recordList,
	savedViews,
	spokenCount,
} from "overlake/desk"

import type {
	Customer,
	Good,
	Order,
	OrderState,
	Review,
	ReviewState,
} from "./data.ts"
import { GROUPS, KINDS, LOW, ORDER_STATES, REVIEW_STATES } from "./data.ts"

// The records. Put your own in these: see the README. Each book has its own
// atom, so a change to one is no news to the others.

export const ordersAtom = atom<Order[]>({ key: `orders`, default: [] })
export const goodsAtom = atom<Good[]>({ key: `goods`, default: [] })
export const customersAtom = atom<Customer[]>({ key: `customers`, default: [] })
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

// What is in view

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

/** The shop's four books, each a view with filters of its own. */
export const yardViews = savedViews<View, string>({
	key: `yard`,
	views: { orders: {}, goods: {}, customers: {}, reviews: {} },
	facets: (view) => FACETS[view],
})

/** Words to find a record by, in whichever book is open. */
export const yardFind = findLine({
	key: `yard`,
	title: `find records`,
	placeholder: `a name, a number, a word`,
	group: `book`,
})

/** The start of the first of so many days, the last of which is today. */
function startOf(since: string): number {
	const days = since === `today` ? 1 : Number.parseInt(since, 10)
	const day = new Date()
	day.setHours(0, 0, 0, 0)
	return day.setDate(day.getDate() - days + 1)
}

/** What `over €50` is over, in cents. */
function centsOf(over: string): number {
	return Number(over.replace(`over €`, ``)) * 100
}

const shownOrdersSelector = selector<Order[]>({
	key: `shownOrders`,
	get: ({ get }) => {
		const customers = get(customerByIdSelector)
		const found = finder(get(yardFind.text))
		const passes = passing<Order>(get(yardViews.filtersOf, `orders`), {
			state: (order, state) => order.state === state,
			since: (order, since) => order.at >= startOf(since),
			total: (order, over) => order.total > centsOf(over),
		})
		return get(ordersAtom).filter(
			(order) =>
				passes(order) &&
				found(`${order.id} ${customers.get(order.customer)?.name ?? ``}`),
		)
	},
})

const shownGoodsSelector = selector<Good[]>({
	key: `shownGoods`,
	get: ({ get }) => {
		const found = finder(get(yardFind.text))
		const passes = passing<Good>(get(yardViews.filtersOf, `goods`), {
			kind: (good, kind) => good.kind === kind,
			stock: ({ stock }, left) =>
				left === `none` ? stock === 0 : stock > 0 && stock < LOW,
		})
		return get(goodsAtom).filter(
			(good) => passes(good) && found(`${good.id} ${good.name}`),
		)
	},
})

const shownCustomersSelector = selector<Customer[]>({
	key: `shownCustomers`,
	get: ({ get }) => {
		const spending = get(spendingSelector)
		const spentBy = ({ id }: Customer): number => spending.get(id)?.spent ?? 0
		const found = finder(get(yardFind.text))
		const passes = passing<Customer>(get(yardViews.filtersOf, `customers`), {
			group: (customer, group) => customer.group === group,
			spent: (customer, over) => spentBy(customer) > centsOf(over),
		})
		return get(customersAtom)
			.filter(
				(customer) =>
					passes(customer) && found(`${customer.name} ${customer.town}`),
			)
			.sort((a, b) => spentBy(b) - spentBy(a))
	},
})

const shownReviewsSelector = selector<Review[]>({
	key: `shownReviews`,
	get: ({ get }) => {
		const goods = get(goodByIdSelector)
		const found = finder(get(yardFind.text))
		const passes = passing<Review>(get(yardViews.filtersOf, `reviews`), {
			state: (review, state) => review.state === state,
			stars: (review, stars) => String(review.stars) === stars,
		})
		return get(reviewsAtom).filter(
			(review) =>
				passes(review) &&
				found(`${goods.get(review.good)?.name ?? ``} ${review.text}`),
		)
	},
})

/** Each book's own list: its cursor, and what is open and picked in it. */
export const orderList = recordList<Order>({
	key: `yardOrders`,
	one: `order`,
	place: `book`,
	records: ordersAtom,
	shown: shownOrdersSelector,
	narrowedBy: [yardViews, yardFind],
	picks: true,
})
export const goodList = recordList<Good>({
	key: `yardGoods`,
	one: `good`,
	place: `book`,
	records: goodsAtom,
	shown: shownGoodsSelector,
	narrowedBy: [yardViews, yardFind],
})
export const customerList = recordList<Customer>({
	key: `yardCustomers`,
	one: `customer`,
	place: `book`,
	records: customersAtom,
	shown: shownCustomersSelector,
	narrowedBy: [yardViews, yardFind],
})
export const reviewList = recordList<Review>({
	key: `yardReviews`,
	one: `review`,
	place: `book`,
	records: reviewsAtom,
	shown: shownReviewsSelector,
	narrowedBy: [yardViews, yardFind],
	picks: true,
})
export const yardLists = {
	orders: orderList,
	goods: goodList,
	customers: customerList,
	reviews: reviewList,
}

// What can be done

/** What the bar is asking about: an order's state, for some orders. */
export const yardChoiceAtom = atom<readonly string[] | undefined>({
	key: `yardChoice`,
	default: undefined,
})

/** A good's changes that have not been kept yet, by its id. */
export type GoodDraft = Partial<Good> & { id: string }
export const goodDraftsAtom = atom<GoodDraft[]>({
	key: `goodDrafts`,
	default: [],
})

/** What has been done in the books, to be undone from any of them. */
export const yardDeeds = deedLog({
	key: `yard`,
	group: `book`,
	of: [ordersAtom, reviewsAtom, goodsAtom, goodDraftsAtom],
})

/** What something was done to, in words: `order 5306`, or `3 orders`. */
function which(ids: readonly string[], one: string): string {
	return ids.length === 1 ? `${one} ${ids[0]}` : spokenCount(ids.length, one)
}

/** Put orders in a state, and let go of them. */
const setOrdersTransaction = transaction<
	(
		ids: readonly string[],
		next: (state: OrderState) => OrderState,
		said: string,
	) => void
>({
	key: `setOrders`,
	do: (tools, ids, next, said) => {
		const { set } = tools
		yardDeeds.done(tools, `${which(ids, `order`)} ${said}`, () => {
			set(ordersAtom, (orders) =>
				orders.map((order) => {
					const state = next(order.state)
					return ids.includes(order.id) && state !== order.state
						? { ...order, state }
						: order
				}),
			)
		})
		set(yardChoiceAtom, undefined)
		set(orderList.picked, [])
	},
})
export function setOrderState(ids: readonly string[], state: OrderState): void {
	runTransaction(setOrdersTransaction)(ids, () => state, state)
}
/** Move orders on: what is ordered is shipped, and what is shipped arrives. */
export function moveOrdersOn(ids: readonly string[]): void {
	runTransaction(setOrdersTransaction)(
		ids,
		(state) =>
			state === `ordered`
				? `shipped`
				: state === `shipped`
					? `delivered`
					: state,
		`moved on`,
	)
}

const REVIEW_SAID: Record<ReviewState, string> = {
	waiting: `waiting`,
	accepted: `let through`,
	rejected: `turned away`,
}
const setReviewsTransaction = transaction<
	(ids: readonly string[], state: ReviewState) => void
>({
	key: `setReviews`,
	do: (tools, ids, state) => {
		const { set } = tools
		const said = `${which(ids, `review`)} ${REVIEW_SAID[state]}`
		yardDeeds.done(tools, said, () => {
			set(reviewsAtom, (reviews) =>
				reviews.map((review) =>
					ids.includes(review.id) && review.state !== state
						? { ...review, state }
						: review,
				),
			)
		})
		set(reviewList.picked, [])
	},
})
export function setReviewState(
	ids: readonly string[],
	state: ReviewState,
): void {
	runTransaction(setReviewsTransaction)(ids, state)
}

/** Change something of a good, without keeping it yet. */
export function draftGood(id: string, part: Partial<Good>): void {
	setState(goodDraftsAtom, (drafts) => {
		const begun = drafts.some((draft) => draft.id === id)
		return begun
			? drafts.map((draft) => (draft.id === id ? { ...draft, ...part } : draft))
			: [...drafts, { ...part, id }]
	})
}
/** Keep what was changed of a good, or put it back as it was. */
const endDraftTransaction = transaction<(id: string, keep: boolean) => void>({
	key: `endDraft`,
	do: (tools, id, keep) => {
		const { get, set } = tools
		const draft = get(goodDraftsAtom).find((each) => each.id === id)
		if (draft === undefined) return
		yardDeeds.done(tools, `good ${id} ${keep ? `kept` : `put back`}`, () => {
			if (keep)
				set(goodsAtom, (goods) =>
					goods.map((good) => (good.id === id ? { ...good, ...draft } : good)),
				)
			set(goodDraftsAtom, (drafts) => drafts.filter((each) => each.id !== id))
		})
	},
})
export function keepGood(id: string): void {
	runTransaction(endDraftTransaction)(id, true)
}
export function putGoodBack(id: string): void {
	runTransaction(endDraftTransaction)(id, false)
}
