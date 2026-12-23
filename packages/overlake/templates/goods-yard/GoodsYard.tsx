import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import type { BarChoice, BarCommand, BarHint } from "overlake/desk"
import {
	DeskFrame,
	moving,
	spokenCount,
	turning,
	useRecords,
} from "overlake/desk"

import { CustomersBook } from "./CustomersBook.tsx"
import type { OrderState } from "./data.ts"
import { ORDER_STATES } from "./data.ts"
import { GoodsBook } from "./GoodsBook.tsx"
import { OrdersBook } from "./OrdersBook.tsx"
import { ReviewsBook } from "./ReviewsBook.tsx"
import type { View } from "./state.ts"
import {
	customerList,
	goodDraftsAtom,
	goodList,
	moveOrdersOn,
	orderList,
	ordersAtom,
	reviewList,
	setOrderState,
	setReviewState,
	yardChoiceAtom,
	yardDeeds,
	yardFind,
	yardViews,
} from "./state.ts"

/**
 * Goods yard: the back office of a small shop, with its orders, its goods,
 * its customers and what they say about them.
 *
 * This file is where to start. It has all that can be done, as one list of
 * commands. Each book is a file of its own, with its columns and its record,
 * and one that you do not want can be deleted. `data.ts` says what each record
 * is, `state.ts` has the records and what is in view, and the README how to
 * put in your own.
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
 * - z takes back what was last done in any of the books.
 */
export function GoodsYard(): SpaElement {
	const getView = useGetter(yardViews.view)
	const getOrders = useGetter(ordersAtom)
	const getChoice = useGetter(yardChoiceAtom)
	const setChoice = useSetter(yardChoiceAtom)
	const getDrafts = useGetter(goodDraftsAtom)
	const books = {
		orders: useRecords(orderList),
		goods: useRecords(goodList),
		customers: useRecords(customerList),
		reviews: useRecords(reviewList),
	}
	const book = () => books[getView()]

	/** Move an order on to its next state, or let a review through. */
	const forward = (): void => {
		if (getView() === `reviews`) setReviewState(reviewList.acted(), `accepted`)
		else moveOrdersOn(orderList.acted())
	}

	const only = (...views: View[]): string | false =>
		!views.includes(getView()) && `only ${views.join(` and `)} have this`
	const commands = (): BarCommand[] => [
		...book().commands(),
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
			run: () => setChoice(orderList.acted()),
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
			run: () => setReviewState(reviewList.acted(), `rejected`),
		},
	]
	/** Those the view has not got say nothing: an order cannot be turned away. */
	/** Goods with changes that wait to be kept: which, if they are few. */
	const unkept = (): string => {
		const drafts = getDrafts()
		return drafts.length > 3
			? spokenCount(drafts.length, `good`)
			: drafts.map((draft) => draft.id).join(`, `)
	}
	const hints = (): BarHint[] =>
		book().getPicked().length > 0
			? [`forward`, `state`, `back`, `select`, `let-go`]
			: [
					`find`,
					moving(),
					`select`,
					`forward`,
					`state`,
					`back`,
					turning(`book`),
				]
	const acts = (): string[] => {
		const moves =
			getView() === `orders`
				? [`forward`, `state`]
				: getView() === `reviews`
					? [`forward`, `back`]
					: []
		if (book().getPicked().length > 0) return [...moves, `let-go`]
		if (book().getOpen() !== undefined) return [`close`, ...moves]
		return [`find`, `undo`]
	}

	const choice = (): BarChoice | undefined => {
		const ids = getChoice()
		if (ids === undefined) return undefined
		const one = ids.length === 1 ? ids[0] : undefined
		return {
			label:
				one === undefined ? spokenCount(ids.length, `order`) : `order ${one}`,
			options: ORDER_STATES,
			current: getOrders().find((order) => order.id === one)?.state,
			onPick: (state) => {
				setOrderState(ids, state as OrderState)
			},
			onLeave: () => {
				setChoice(undefined)
			},
		}
	}

	return (
		<DeskFrame
			title="goods yard"
			views={yardViews}
			find={yardFind}
			deeds={yardDeeds}
			said={
				<>
					<span>{book().said()}</span>
					{getView() === `goods` && getDrafts().length > 0 ? (
						<span>{unkept()} not kept</span>
					) : null}
				</>
			}
			picked={book().getPicked().length}
			commands={commands()}
			hints={hints()}
			acts={acts()}
			choice={choice()}
		>
			{getView() === `orders` ? (
				<OrdersBook />
			) : getView() === `goods` ? (
				<GoodsBook />
			) : getView() === `customers` ? (
				<CustomersBook />
			) : (
				<ReviewsBook />
			)}
		</DeskFrame>
	)
}
