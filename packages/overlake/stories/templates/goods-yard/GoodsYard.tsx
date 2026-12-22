import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState } from "atom.io"

import { FrameColumn } from "../kit/FrameColumn.tsx"
import { MOVE, useRecords } from "../../../src/desk/record-list.ts"
import type {
	FrameChoice,
	FrameCommand,
	FrameHint,
} from "../kit/TemplateFrame.tsx"
import { countOf, TemplateFrame, turning } from "../kit/TemplateFrame.tsx"
import { ViewFilters } from "../kit/ViewFilters.tsx"
import type { OrderState } from "./yard-data.ts"
import { ORDER_STATES } from "./yard-data.ts"
import type { View } from "./yard-state.ts"
import {
	BOOKS,
	resetYard,
	setOrderState,
	setReviewState,
	yardAtom,
	yardChoiceAtom,
	yardFind,
	yardViews,
} from "./yard-state.ts"
import {
	CustomersLedger,
	GoodsLedger,
	OrdersLedger,
	ReviewsLedger,
} from "./YardLedgers.tsx"
import {
	CustomerSheet,
	GoodSheet,
	OrderSheet,
	ReviewSheet,
} from "./YardSheets.tsx"

/** What one of each book is called. */
const ONE: Record<View, string> = {
	orders: `order`,
	goods: `good`,
	customers: `customer`,
	reviews: `review`,
}

/**
 * Goods yard: the back office of a small shop, with its orders, its goods,
 * its customers and what they say about them.
 *
 * Based on react-admin's Posters Galore demo (the four books of a shop,
 * each a list with filters beside it and a record opened from it), with
 * the forms of Ant Design Pro. Drawn in Overlake: each book is a pivot
 * item, its filters a line of words, a record opens in a column beside the
 * list, and a good is changed in the desk's own form rows.
 *
 * - Each book keeps its own filters, cursor and open record.
 * - The keys that move go from row to row, Enter opens, Escape closes.
 * - v picks orders and reviews. f sends an order forward (ordered to shipped
 *   to delivered) and lets a review through; x turns a review away; t sets
 *   an order's state. Each acts on what is picked, or else on
 *   what is open, or the cursor's.
 * - / finds a record by its words.
 */
export function GoodsYard(props: { view?: View }): SpaElement {
	resetYard(props.view)

	const getView = useGetter(yardViews.view)
	const getYard = useGetter(yardAtom)
	const getChoice = useGetter(yardChoiceAtom)
	const setChoice = useSetter(yardChoiceAtom)
	const books = {
		orders: useRecords(BOOKS.orders),
		goods: useRecords(BOOKS.goods),
		customers: useRecords(BOOKS.customers),
		reviews: useRecords(BOOKS.reviews),
	}
	const book = () => books[getView()]
	const picks = (): boolean => getView() === `orders` || getView() === `reviews`

	/** Move an order on to its next state, or let a review through. */
	const forward = (): void => {
		if (getView() === `reviews`) {
			setReviewState(BOOKS.reviews.acted(), `accepted`)
			return
		}
		for (const id of BOOKS.orders.acted()) {
			const order = getState(yardAtom).orders.find((each) => each.id === id)
			if (order?.state === `ordered`) setOrderState([id], `shipped`)
			else if (order?.state === `shipped`) setOrderState([id], `delivered`)
		}
	}

	const only = (...views: View[]): string | false =>
		!views.includes(getView()) && `only ${views.join(` and `)} have this`
	const commands = (): FrameCommand[] => [
		...book().commands({ one: ONE[getView()], place: `book`, picks: picks() }),
		{
			id: `forward`,
			label: getView() === `reviews` ? `let through` : `move on`,
			title: getView() === `reviews` ? `let it through` : `move it on`,
			group: getView() === `reviews` ? `review` : `order`,
			keys: [`f`],
			icon: getView() === `reviews` ? `check` : `next`,
			words: [`ship`, `deliver`, `accept`, `approve`],
			off: only(`orders`, `reviews`),
			run: forward,
		},
		{
			id: `state`,
			label: `state`,
			title: `set its state`,
			group: `order`,
			keys: [`t`],
			icon: `edit`,
			off: only(`orders`),
			run: () => setChoice(BOOKS.orders.acted()),
		},
		{
			id: `back`,
			label: `turn away`,
			title: `turn it away`,
			group: `review`,
			role: `remove`,
			icon: `close`,
			words: [`reject`],
			off: only(`reviews`),
			run: () => setReviewState(BOOKS.reviews.acted(), `rejected`),
		},
	]
	/** Those the view has not got say nothing: an order cannot be turned away. */
	const hints = (): FrameHint[] =>
		book().getPicked().length > 0
			? [`forward`, `state`, `back`, `select`, `let-go`]
			: [`find`, MOVE, `select`, `forward`, `state`, `back`, turning(`book`)]
	const acts = (): string[] => {
		const moves =
			getView() === `orders`
				? [`forward`, `state`]
				: getView() === `reviews`
					? [`forward`, `back`]
					: []
		if (book().getPicked().length > 0) return [...moves, `let-go`]
		if (book().getOpen() !== undefined) return [`close`, ...moves]
		return [`find`]
	}

	const sheet = (): SpaElement | null => {
		const id = book().getOpen()
		if (id === undefined) return null
		const yard = getYard()
		switch (getView()) {
			case `orders`: {
				const order = yard.orders.find((each) => each.id === id)
				return order === undefined ? null : <OrderSheet order={order} />
			}
			case `goods`: {
				const good = yard.goods.find((each) => each.id === id)
				return good === undefined ? null : <GoodSheet good={good} />
			}
			case `customers`: {
				const customer = yard.customers.find((each) => each.id === id)
				return customer === undefined ? null : (
					<CustomerSheet customer={customer} />
				)
			}
			case `reviews`: {
				const review = yard.reviews.find((each) => each.id === id)
				return review === undefined ? null : <ReviewSheet review={review} />
			}
		}
	}

	const choice = (): FrameChoice | undefined => {
		const ids = getChoice()
		if (ids === undefined) return undefined
		const one = ids.length === 1 ? ids[0] : undefined
		return {
			label: one === undefined ? countOf(ids.length, `order`) : `order ${one}`,
			options: ORDER_STATES,
			current: getYard().orders.find((order) => order.id === one)?.state,
			onPick: (state) => {
				setOrderState(ids, state as OrderState)
				setChoice(undefined)
			},
			onLeave: () => {
				setChoice(undefined)
			},
		}
	}

	return (
		<TemplateFrame
			title="goods yard"
			views={yardViews.names}
			view={getView()}
			onView={yardViews.show}
			filters={<ViewFilters of={yardViews} />}
			said={<span>{countOf(book().getShown().length, ONE[getView()])}</span>}
			count={book().getPicked().length}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			find={yardFind}
			choice={choice()}
		>
			<FrameColumn
				label={getView()}
				front={book().getOpen() === undefined}
				weight={3}
			>
				{getView() === `orders` ? (
					<OrdersLedger />
				) : getView() === `goods` ? (
					<GoodsLedger />
				) : getView() === `customers` ? (
					<CustomersLedger />
				) : (
					<ReviewsLedger />
				)}
			</FrameColumn>
			{book().getOpen() === undefined ? null : (
				<FrameColumn label={ONE[getView()]} need={2} front weight={2}>
					{sheet()}
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
