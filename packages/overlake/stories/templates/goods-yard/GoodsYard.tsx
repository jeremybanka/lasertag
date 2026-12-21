import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameCommand, FrameHint } from "../kit/TemplateFrame.tsx"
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

	const cursor = (): string | undefined => getState(viewCursorSelector).id
	const only = (...views: View[]): string | undefined =>
		views.includes(getView())
			? undefined
			: `only ${views.join(` and `)} have this`
	const commands = (): FrameCommand[] => [
		{
			id: `find`,
			name: `find`,
			group: `book`,
			keys: [`/`],
			icon: `search`,
			run: find,
		},
		{
			id: `next`,
			name: `next row`,
			group: `book`,
			keys: [`j`, `ArrowDown`],
			run: () => stepCursor(1),
		},
		{
			id: `previous`,
			name: `row before`,
			group: `book`,
			keys: [`k`, `ArrowUp`],
			run: () => stepCursor(-1),
		},
		{
			id: `open`,
			name: `open the row`,
			brief: `open`,
			group: `book`,
			keys: [`Enter`],
			run: () => openRecord(cursor()),
		},
		{
			id: `close`,
			name: `back to the list`,
			brief: `close`,
			group: `book`,
			keys: [`Escape`],
			icon: `back`,
			off: getOpen() === undefined ? `nothing is open` : undefined,
			run: () => openRecord(undefined),
		},
		{
			id: `let-go`,
			name: `let go`,
			group: `book`,
			keys: [`Escape`],
			icon: `back`,
			words: [`deselect`, `unselect`],
			off: getSelection().length === 0 ? `nothing is selected` : undefined,
			run: letGo,
		},
		{
			id: `select`,
			name: `select it`,
			brief: `select`,
			group: `book`,
			keys: [`x`],
			off: only(`orders`, `reviews`),
			run: () => {
				const id = cursor()
				if (id !== undefined) toggleSelected(id)
			},
		},
		{
			id: `forward`,
			name: getView() === `reviews` ? `let it through` : `move it on`,
			brief: getView() === `reviews` ? `let through` : `move on`,
			group: getView() === `reviews` ? `review` : `order`,
			keys: [`v`],
			icon: getView() === `reviews` ? `check` : `next`,
			words: [`ship`, `deliver`, `accept`, `approve`],
			off: only(`orders`, `reviews`),
			run: forward,
		},
		{
			id: `state`,
			name: `set its state`,
			brief: `state`,
			group: `order`,
			keys: [`s`],
			icon: `edit`,
			off: only(`orders`),
			run: () => setChoice(actedOn()),
		},
		{
			id: `back`,
			name: `turn it away`,
			brief: `turn away`,
			group: `review`,
			keys: [`c`],
			icon: `close`,
			words: [`reject`],
			off: only(`reviews`),
			run: back,
		},
	]
	/** Those the view has not got say nothing: an order cannot be turned away. */
	const hints = (): FrameHint[] =>
		getSelection().length > 0
			? [`forward`, `state`, `back`, `select`, `let-go`]
			: [
					`find`,
					{ of: [`next`, `previous`], say: `move` },
					`select`,
					`forward`,
					`state`,
					`back`,
					{ of: [`frame:view-before`, `frame:view-next`], say: `book` },
				]
	const acts = (): string[] => {
		const moves =
			getView() === `orders`
				? [`forward`, `state`]
				: getView() === `reviews`
					? [`forward`, `back`]
					: []
		if (getSelection().length > 0) return [...moves, `let-go`]
		if (getOpen() !== undefined) return [`close`, ...moves]
		return [`find`]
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
			commands={commands()}
			hints={hints()}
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
