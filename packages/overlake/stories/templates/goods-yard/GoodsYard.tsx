import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { keyOf, lookup, turn } from "../../../src/foundations/index.ts"
import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameAct, FrameKey } from "../kit/TemplateFrame.tsx"
import { TemplateFrame } from "../kit/TemplateFrame.tsx"
import { ORDER_STATES } from "./yard-data.ts"
import type { View } from "./yard-state.ts"
import {
	actedOn,
	clearFilters,
	FACETS,
	letGo,
	openRecord,
	resetYard,
	setFacet,
	setOrderState,
	setReviewState,
	shownCustomersSelector,
	shownGoodsSelector,
	shownOrdersSelector,
	shownReviewsSelector,
	stepCursor,
	toggleSelected,
	turnView,
	viewCursorSelector,
	viewFiltersSelector,
	viewOpenSelector,
	viewSelectionSelector,
	VIEWS,
	yardAtom,
	yardChoiceAtom,
	yardFindAtom,
	yardViewAtom,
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

/** What one of each book is called, for the count on the bar. */
const ONE: Record<View, [string, string]> = {
	orders: [`order`, `orders`],
	goods: [`good`, `goods`],
	customers: [`customer`, `customers`],
	reviews: [`review`, `reviews`],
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
 * - q and e turn from book to book; each keeps its own filters, cursor and
 *   open record.
 * - j and k (or the arrows) move the cursor, Enter opens, Escape closes.
 * - x selects orders and reviews. v moves an order on (ordered to shipped
 *   to delivered) and lets a review through; c turns a review away; s
 *   sets an order's state. Each acts on the selection, or else the cursor.
 * - / finds a record by its words.
 */
export function GoodsYard(props: { view?: View }): SpaElement {
	resetYard(props.view)

	const getView = useGetter(yardViewAtom)
	const setView = useSetter(yardViewAtom)
	const getFilters = useGetter(viewFiltersSelector)
	const getYard = useGetter(yardAtom)
	const getOpen = useGetter(viewOpenSelector)
	const getSelection = useGetter(viewSelectionSelector)
	const getFind = useGetter(yardFindAtom)
	const setFind = useSetter(yardFindAtom)
	const getChoice = useGetter(yardChoiceAtom)
	const setChoice = useSetter(yardChoiceAtom)
	const getOrders = useGetter(shownOrdersSelector)
	const getGoods = useGetter(shownGoodsSelector)
	const getCustomers = useGetter(shownCustomersSelector)
	const getReviews = useGetter(shownReviewsSelector)
	useGetter(viewCursorSelector)

	const shownCount = (): number => {
		switch (getView()) {
			case `orders`:
				return getOrders().length
			case `goods`:
				return getGoods().length
			case `customers`:
				return getCustomers().length
			case `reviews`:
				return getReviews().length
		}
	}
	const selects = (): boolean =>
		getView() === `orders` || getView() === `reviews`

	/** Move an order on to its next state, or let a review through. */
	const forward = (): void => {
		const ids = actedOn()
		if (getView() === `reviews`) setReviewState(ids, `accepted`)
		if (getView() !== `orders`) return
		for (const id of ids) {
			const order = getState(yardAtom).orders.find((each) => each.id === id)
			if (order?.state === `ordered`) setOrderState([id], `shipped`)
			else if (order?.state === `shipped`) setOrderState([id], `delivered`)
		}
	}
	const back = (): void => {
		if (getView() === `reviews`) setReviewState(actedOn(), `rejected`)
	}
	const find = (): void => {
		setFind((now) => ({ ...now, open: true, typing: now.kept }))
	}

	const keys = (): FrameKey[] => {
		const moves: FrameKey[] =
			getView() === `orders`
				? [
						[`v`, `move on`],
						[`s`, `state`],
					]
				: getView() === `reviews`
					? [
							[`v`, `let through`],
							[`c`, `turn away`],
						]
					: []
		if (getSelection().length > 0)
			return [...moves, [`x`, `select`], [`esc`, `let go`]]
		return [
			[`/`, `find`],
			[`j k`, `move`],
			...(selects() ? ([[`x`, `select`]] as FrameKey[]) : []),
			...moves,
			[`q e`, `book`],
		]
	}
	const acts = (): FrameAct[] => {
		const moves: FrameAct[] =
			getView() === `orders`
				? [
						{ icon: `next`, label: `move on`, run: forward },
						{ icon: `edit`, label: `state`, run: () => setChoice(actedOn()) },
					]
				: getView() === `reviews`
					? [
							{ icon: `check`, label: `let through`, run: forward },
							{ icon: `close`, label: `turn away`, run: back },
						]
					: []
		if (getSelection().length > 0) {
			return [...moves, { icon: `back`, label: `let go`, run: letGo }]
		}
		if (getOpen() !== undefined) {
			return [
				{
					icon: `back`,
					label: `back to the list`,
					run: () => openRecord(undefined),
				},
				...moves,
			]
		}
		return [{ icon: `search`, label: `find`, run: find }]
	}

	const sheet = (): SpaElement | null => {
		const id = getOpen()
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

	return (
		<TemplateFrame
			title="goods yard"
			views={[...VIEWS]}
			view={getView()}
			onView={(view) => {
				setView(view as View)
			}}
			filters={
				<FilterLine
					facets={Object.entries(FACETS[getView()]).map(([name, options]) => ({
						name,
						value: getFilters()[name] ?? `any`,
						options: [...options],
						onChoose: (option) => {
							setFacet(name, option)
						},
					}))}
					onClear={clearFilters}
				/>
			}
			said={
				<>
					<b>{getView()}</b>
					<span>
						{shownCount() === 1
							? `1 ${ONE[getView()][0]}`
							: `${shownCount()} ${ONE[getView()][1]}`}
					</span>
					{getSelection().length > 0 ? (
						<b>{getSelection().length} selected</b>
					) : null}
					{getFind().kept === `` ? null : <span>“{getFind().kept}”</span>}
				</>
			}
			count={getSelection().length}
			keys={keys()}
			acts={acts()}
			ask={
				getFind().open
					? {
							label: `find`,
							placeholder: `a name, a number, a word`,
							value: getFind().typing,
							onInput: (typing) => {
								setFind((now) => ({ ...now, typing }))
							},
							onEnd: (keep) => {
								setFind((now) => ({
									open: false,
									typing: ``,
									kept: keep ? now.typing.trim() : now.kept,
								}))
							},
						}
					: undefined
			}
			choice={
				getChoice() === undefined
					? undefined
					: {
							label:
								getChoice()!.length === 1
									? `order ${getChoice()![0]}`
									: `${getChoice()!.length} orders`,
							options: ORDER_STATES,
							current:
								getChoice()!.length === 1
									? getYard().orders.find((each) => each.id === getChoice()![0])
											?.state
									: undefined,
							onPick: (state) => {
								setOrderState(
									getChoice() ?? [],
									state as (typeof ORDER_STATES)[number],
								)
								setChoice(undefined)
							},
							onLeave: () => {
								setChoice(undefined)
							},
						}
			}
			onKey={(event) => {
				const key = keyOf(event)
				if (key === undefined) return
				const page = turn(key, `desk`)
				const cursor = getState(viewCursorSelector).id
				const act = lookup(event, {
					"/": find,
					j: () => stepCursor(1),
					ArrowDown: () => stepCursor(1),
					k: () => stepCursor(-1),
					ArrowUp: () => stepCursor(-1),
					Enter: () => openRecord(cursor),
					Escape: () => {
						if (getState(viewOpenSelector) !== undefined) openRecord(undefined)
						else letGo()
					},
					x: () => {
						if (selects() && cursor !== undefined) toggleSelected(cursor)
					},
					v: forward,
					c: back,
					s: () => {
						if (getView() === `orders`) setChoice(actedOn())
					},
				})
				if (act !== undefined) act()
				else if (page !== undefined) turnView(page)
				else return
				event.preventDefault()
			}}
		>
			<FrameColumn
				label={ONE[getView()][1]}
				front={getOpen() === undefined}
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
			{getOpen() === undefined ? null : (
				<FrameColumn label={ONE[getView()][0]} need={2} front weight={2}>
					{sheet()}
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
