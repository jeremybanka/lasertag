import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import { atom } from "atom.io"

import { FormButton } from "../../../src/desk/FormButton.tsx"
import { FormChoice } from "../../../src/desk/FormChoice.tsx"
import { FormField } from "../../../src/desk/FormField.tsx"
import { FormNumber } from "../../../src/desk/FormNumber.tsx"
import { FormRow } from "../../../src/desk/FormRow.tsx"
import { Ledger } from "../kit/Ledger.tsx"
import { Named } from "../kit/Named.tsx"
import { useRecords } from "../../../src/desk/record-list.ts"
import { RecordSheet } from "../kit/RecordSheet.tsx"
import { Stars } from "../kit/Stars.tsx"
import type { Customer, Good, Kind, Order, Review } from "./yard-data.ts"
import { agoOf, DELIVERY, FREE_FROM, KINDS, moneyOf } from "./yard-data.ts"
import { sinceOf } from "./YardLedgers.tsx"
import {
	BOOKS,
	customerByIdSelector,
	goodByIdSelector,
	ordersAtom,
	reviewsAtom,
	saveGood,
	setOrderState,
	setReviewState,
	spendingSelector,
	yardChoiceAtom,
} from "./yard-state.ts"

/** An order: whose, where to, what was in it and what it came to. */
export function OrderSheet(props: { order: Order }): SpaElement {
	const getCustomers = useGetter(customerByIdSelector)
	const getGoods = useGetter(goodByIdSelector)
	const setChoice = useSetter(yardChoiceAtom)
	const { isActed } = useRecords(BOOKS.orders)
	// While other orders are selected, the keys are done to those.
	const key = (name: string): string | undefined =>
		isActed(props.order.id) ? name : undefined
	const customer = (): Customer | undefined =>
		getCustomers().get(props.order.customer)
	const lines = (): {
		name: string
		count: number
		price: number
		id: string
	}[] =>
		props.order.lines.map((line) => {
			const good = getGoods().get(line.good)
			return {
				id: line.good,
				name: good?.name ?? line.good,
				count: line.count,
				price: good?.price ?? 0,
			}
		})
	const subtotal = (): number =>
		lines().reduce((sum, line) => sum + line.price * line.count, 0)
	return (
		<RecordSheet
			title={`order ${props.order.id}`}
			lead={`${props.order.state}, ${agoOf(props.order.ago)}`}
			facts={[
				[`customer`, <Named name={customer()?.name ?? ``} />],
				[`to`, customer()?.town ?? ``],
				[`goods`, moneyOf(subtotal())],
				[`delivery`, subtotal() >= FREE_FROM ? `free` : moneyOf(DELIVERY)],
				[`total`, <b>{moneyOf(props.order.total)}</b>],
			]}
			parts={[
				{
					heading: `what was in it`,
					body: (
						<Ledger
							label="lines"
							rows={lines()}
							columns={[
								{
									name: `good`,
									width: `minmax(0, 1fr)`,
									cell: (line) => line.name,
								},
								{
									name: `of`,
									width: `4ch`,
									align: `end`,
									cell: (line) => `${line.count}×`,
									tone: () => `soft`,
								},
								{
									name: `each`,
									width: `9ch`,
									align: `end`,
									cell: (line) => moneyOf(line.price),
									tone: () => `soft`,
								},
								{
									name: `sum`,
									width: `9ch`,
									align: `end`,
									cell: (line) => moneyOf(line.price * line.count),
								},
							]}
						/>
					),
				},
			]}
			acts={
				<>
					{props.order.state === `ordered` ? (
						<FormButton
							variant="accent"
							hint={key(`f`)}
							onClick={() => {
								setOrderState([props.order.id], `shipped`)
							}}
						>
							ship it
						</FormButton>
					) : null}
					{props.order.state === `shipped` ? (
						<FormButton
							variant="accent"
							hint={key(`f`)}
							onClick={() => {
								setOrderState([props.order.id], `delivered`)
							}}
						>
							delivered
						</FormButton>
					) : null}
					<FormButton
						hint={key(`t`)}
						onClick={() => {
							setChoice([props.order.id])
						}}
					>
						set state
					</FormButton>
				</>
			}
		/>
	)
}

/** A good being changed, before it is kept: one at a time. */
const goodDraftAtom = atom<Good | undefined>({
	key: `goodDraft`,
	default: undefined,
})

/**
 * A good, to change: its name, its price, how many are in stock and what
 * kind it is, in the desk's own form rows. Nothing is kept until it is
 * kept, and "put back" leaves it as it was.
 */
export function GoodSheet(props: { good: Good }): SpaElement {
	const getKept = useGetter(goodDraftAtom)
	const setDraft = useSetter(goodDraftAtom)
	const getReviews = useGetter(reviewsAtom)
	// A draft of another good is left behind when this one is opened.
	const getDraft = (): Good | undefined =>
		getKept()?.id === props.good.id ? getKept() : undefined
	const draft = (): Good => getDraft() ?? props.good
	const change = (part: Partial<Good>): void => {
		setDraft({ ...draft(), ...part })
	}
	const rating = (): string => {
		const reviews = getReviews().filter(
			(review) => review.good === props.good.id && review.state === `accepted`,
		)
		if (reviews.length === 0) return `none yet`
		const mean =
			reviews.reduce((sum, review) => sum + review.stars, 0) / reviews.length
		return `${mean.toFixed(1)} of 5, from ${reviews.length}`
	}
	return (
		<RecordSheet
			title={draft().name}
			lead={`${props.good.kind}, ${props.good.id}`}
			facts={[
				[`sold`, `${props.good.sold} in 30 days`],
				[`rated`, rating()],
			]}
			parts={[
				{
					heading: `change it`,
					body: (
						<>
							<FormRow label="name">
								<FormField
									name={`good-name-${props.good.id}`}
									label="name"
									value={draft().name}
									onChange={(name) => {
										change({ name })
									}}
								/>
							</FormRow>
							<FormRow label="price">
								<FormNumber
									label="price"
									mark="€"
									min={0}
									step={0.5}
									value={draft().price / 100}
									onChange={(price) => {
										change({ price: Math.round(price * 100) })
									}}
								/>
							</FormRow>
							<FormRow
								label="in stock"
								remark={
									draft().stock === 0 ? `none: it shows as sold out` : undefined
								}
							>
								<FormNumber
									label="in stock"
									min={0}
									value={draft().stock}
									onChange={(stock) => {
										change({ stock: Math.round(stock) })
									}}
								/>
							</FormRow>
							<FormRow label="kind">
								<FormChoice
									label="kind"
									options={KINDS}
									value={draft().kind}
									onChange={(kind) => {
										change({ kind })
									}}
								/>
							</FormRow>
						</>
					),
				},
			]}
			acts={
				<>
					<FormButton
						variant="accent"
						disabled={getDraft() === undefined}
						onClick={() => {
							saveGood(draft())
							setDraft(undefined)
						}}
					>
						keep
					</FormButton>
					<FormButton
						disabled={getDraft() === undefined}
						onClick={() => {
							setDraft(undefined)
						}}
					>
						put back
					</FormButton>
				</>
			}
		/>
	)
}

/** A customer: who, since when, and everything they have ordered. */
export function CustomerSheet(props: { customer: Customer }): SpaElement {
	const getOrders = useGetter(ordersAtom)
	const getSpending = useGetter(spendingSelector)
	const orders = (): Order[] =>
		getOrders().filter((order) => order.customer === props.customer.id)
	const spent = (): { spent: number; orders: number } =>
		getSpending().get(props.customer.id) ?? { spent: 0, orders: 0 }
	return (
		<RecordSheet
			title={<Named name={props.customer.name} />}
			lead={`${props.customer.group}, in ${props.customer.town}`}
			facts={[
				[`first order`, `${sinceOf(props.customer.since)} ago`],
				[`orders`, String(spent().orders)],
				[`spent`, moneyOf(spent().spent)],
				[
					`each order`,
					spent().orders === 0
						? `none yet`
						: moneyOf(Math.round(spent().spent / spent().orders)),
				],
			]}
			parts={[
				{
					heading: `what they ordered`,
					body: (
						<Ledger
							label="their orders"
							rows={orders()}
							empty="Nothing yet."
							columns={[
								{
									name: `day`,
									width: `10ch`,
									cell: (order) => agoOf(order.ago),
									tone: () => `soft`,
								},
								{
									name: `order`,
									width: `minmax(0, 1fr)`,
									cell: (order) => order.id,
								},
								{
									name: `state`,
									width: `10ch`,
									cell: (order) => order.state,
									tone: () => `soft`,
								},
								{
									name: `total`,
									width: `9ch`,
									align: `end`,
									cell: (order) => moneyOf(order.total),
								},
							]}
						/>
					),
				},
			]}
		/>
	)
}

/** A review, to read in full and let through or turn away. */
export function ReviewSheet(props: { review: Review }): SpaElement {
	const getCustomers = useGetter(customerByIdSelector)
	const getGoods = useGetter(goodByIdSelector)
	const { isActed } = useRecords(BOOKS.reviews)
	const key = (name: string): string | undefined =>
		isActed(props.review.id) ? name : undefined
	const good = (): string => getGoods().get(props.review.good)?.name ?? ``
	const by = (): string => getCustomers().get(props.review.customer)?.name ?? ``
	return (
		<RecordSheet
			title={good()}
			lead={props.review.text}
			facts={[
				[`stars`, <Stars count={props.review.stars} />],
				[`by`, <Named name={by()} />],
				[`when`, agoOf(props.review.ago)],
				[`state`, props.review.state],
			]}
			acts={
				<>
					<FormButton
						variant="accent"
						hint={key(`f`)}
						disabled={props.review.state === `accepted`}
						onClick={() => {
							setReviewState([props.review.id], `accepted`)
						}}
					>
						let through
					</FormButton>
					<FormButton
						hint={key(`x`)}
						disabled={props.review.state === `rejected`}
						onClick={() => {
							setReviewState([props.review.id], `rejected`)
						}}
					>
						turn away
					</FormButton>
				</>
			}
		/>
	)
}
