import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"

import { Ledger } from "../kit/Ledger.tsx"
import { Named } from "../kit/Named.tsx"
import { Stars } from "../kit/Stars.tsx"
import type { Customer, Good, Order, Review } from "./yard-data.ts"
import { agoOf, moneyOf } from "./yard-data.ts"
import {
	LOW,
	openRecord,
	pointAt,
	shownCustomersSelector,
	shownGoodsSelector,
	shownOrdersSelector,
	shownReviewsSelector,
	spendingSelector,
	toggleSelected,
	viewCursorSelector,
	viewOpenSelector,
	viewSelectionSelector,
	yardAtom,
} from "./yard-state.ts"

/** How long ago, in the largest whole unit that says it. */
export function sinceOf(days: number): string {
	if (days < 31) return days === 1 ? `1 day` : `${days} days`
	if (days < 365) return `${Math.floor(days / 30)} months`
	const years = Math.floor(days / 365)
	return years === 1 ? `a year` : `${years} years`
}

function useLedger(): {
	cursor: () => { id: string | undefined; by: `keys` | `pointer` }
	open: () => string | undefined
	selected: () => readonly string[]
} {
	return {
		cursor: useGetter(viewCursorSelector),
		open: useGetter(viewOpenSelector),
		selected: useGetter(viewSelectionSelector),
	}
}

/** Every order, newest first: when, whose, what state it is in and its total. */
export function OrdersLedger(): SpaElement {
	const getOrders = useGetter(shownOrdersSelector)
	const getYard = useGetter(yardAtom)
	const ledger = useLedger()
	const nameOf = (order: Order): string =>
		getYard().customers.find((each) => each.id === order.customer)?.name ?? ``
	return (
		<Ledger<Order>
			label="orders"
			rows={getOrders()}
			rowKey={(order) => order.id}
			cursor={ledger.cursor()}
			open={ledger.open()}
			selected={ledger.selected()}
			onCursor={pointAt}
			onOpen={openRecord}
			onSelect={toggleSelected}
			columns={[
				{
					name: `day`,
					width: `calc(var(--frame-inset) + 9ch)`,
					cell: (o) => agoOf(o.ago),
					tone: () => `soft`,
				},
				{ name: `order`, width: `6ch`, cell: (o) => o.id },
				{
					name: `customer`,
					width: `minmax(0, 1fr)`,
					cell: (o) => <Named name={nameOf(o)} />,
				},
				{
					name: `goods`,
					width: `7ch`,
					align: `end`,
					wide: true,
					cell: (o) =>
						String(o.lines.reduce((sum, line) => sum + line.count, 0)),
					tone: () => `soft`,
				},
				{
					name: `state`,
					width: `10ch`,
					wide: true,
					cell: (o) => o.state,
					tone: (o) =>
						o.state === `ordered`
							? `strong`
							: o.state === `cancelled`
								? `soft`
								: undefined,
				},
				{
					name: `total`,
					width: `10ch`,
					align: `end`,
					cell: (o) => moneyOf(o.total),
				},
			]}
		/>
	)
}

/** Every good: its kind, its price, how many are left and how many sold. */
export function GoodsLedger(): SpaElement {
	const getGoods = useGetter(shownGoodsSelector)
	const ledger = useLedger()
	return (
		<Ledger<Good>
			label="goods"
			rows={getGoods()}
			rowKey={(good) => good.id}
			cursor={ledger.cursor()}
			open={ledger.open()}
			onCursor={pointAt}
			onOpen={openRecord}
			columns={[
				{
					name: `ref`,
					width: `calc(var(--frame-inset) + 5ch)`,
					cell: (g) => g.id,
					tone: () => `soft`,
				},
				{ name: `name`, width: `minmax(0, 1fr)`, cell: (g) => g.name },
				{
					name: `kind`,
					width: `7ch`,
					wide: true,
					cell: (g) => g.kind,
					tone: () => `soft`,
				},
				{
					name: `price`,
					width: `9ch`,
					align: `end`,
					cell: (g) => moneyOf(g.price),
				},
				{
					name: `left`,
					width: `6ch`,
					align: `end`,
					cell: (g) => (g.stock === 0 ? `none` : String(g.stock)),
					tone: (g) =>
						g.stock === 0 ? `error` : g.stock < LOW ? `warn` : undefined,
				},
				{
					name: `sold`,
					width: `6ch`,
					align: `end`,
					wide: true,
					cell: (g) => String(g.sold),
					tone: () => `soft`,
				},
			]}
		/>
	)
}

/** Every customer, those who have spent the most first. */
export function CustomersLedger(): SpaElement {
	const getCustomers = useGetter(shownCustomersSelector)
	const getSpending = useGetter(spendingSelector)
	const ledger = useLedger()
	const of = (c: Customer): { spent: number; orders: number } =>
		getSpending().get(c.id) ?? { spent: 0, orders: 0 }
	return (
		<Ledger<Customer>
			label="customers"
			rows={getCustomers()}
			rowKey={(customer) => customer.id}
			cursor={ledger.cursor()}
			open={ledger.open()}
			onCursor={pointAt}
			onOpen={openRecord}
			columns={[
				{
					name: `name`,
					width: `minmax(calc(var(--frame-inset) + 12ch), 1fr)`,
					cell: (c) => <Named name={c.name} />,
				},
				{
					name: `town`,
					width: `14ch`,
					wide: true,
					cell: (c) => c.town,
					tone: () => `soft`,
				},
				{
					name: `group`,
					width: `8ch`,
					cell: (c) => c.group,
					tone: (c) => (c.group === `new` ? `strong` : `soft`),
				},
				{
					name: `orders`,
					width: `7ch`,
					align: `end`,
					wide: true,
					cell: (c) => String(of(c).orders),
				},
				{
					name: `spent`,
					width: `10ch`,
					align: `end`,
					cell: (c) => moneyOf(of(c).spent),
				},
			]}
		/>
	)
}

/** Every review, newest first, with those waiting to be read in full ink. */
export function ReviewsLedger(): SpaElement {
	const getReviews = useGetter(shownReviewsSelector)
	const getYard = useGetter(yardAtom)
	const ledger = useLedger()
	const goodOf = (r: Review): string =>
		getYard().goods.find((each) => each.id === r.good)?.name ?? ``
	return (
		<Ledger<Review>
			label="reviews"
			rows={getReviews()}
			rowKey={(review) => review.id}
			cursor={ledger.cursor()}
			open={ledger.open()}
			selected={ledger.selected()}
			onCursor={pointAt}
			onOpen={openRecord}
			onSelect={toggleSelected}
			columns={[
				{
					name: `day`,
					width: `calc(var(--frame-inset) + 9ch)`,
					cell: (r) => agoOf(r.ago),
					tone: () => `soft`,
				},
				{ name: `stars`, width: `8ch`, cell: (r) => <Stars count={r.stars} /> },
				{ name: `good`, width: `minmax(0, 1fr)`, cell: goodOf },
				{
					name: `said`,
					width: `minmax(0, 1.4fr)`,
					wide: true,
					cell: (r) => r.text,
					tone: () => `soft`,
				},
				{
					name: `state`,
					width: `9ch`,
					cell: (r) => r.state,
					tone: (r) => (r.state === `waiting` ? `strong` : `soft`),
				},
			]}
		/>
	)
}
