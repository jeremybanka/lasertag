import type { SpaElement } from "@atom.io/spa"
import { useGetter, useSetter } from "@atom.io/spa"
import type { LedgerColumn } from "overlake/desk"
import {
	FormButton,
	FrameColumn,
	LedgerTable,
	RecordSheet,
	SigilName,
	spokenDay,
	useRecords,
} from "overlake/desk"

import type { Customer, Order } from "./data.ts"
import { DELIVERY, FREE_FROM, moneyOf } from "./data.ts"
import {
	customerByIdSelector,
	goodByIdSelector,
	orderList,
	setOrderState,
	yardChoiceAtom,
} from "./state.ts"

/** The orders, and beside them the one that is open. */
export function OrdersBook(): SpaElement {
	return (
		<>
			<FrameColumn label="orders" weight={3}>
				<OrdersLedger />
			</FrameColumn>
			<FrameColumn
				of={orderList}
				weight={2}
				draw={(order) => <OrderSheet order={order} />}
			/>
		</>
	)
}

/** Every order, newest first: when, whose, what state it is in and its total. */
function OrdersLedger(): SpaElement {
	const getCustomers = useGetter(customerByIdSelector)
	const nameOf = (order: Order): string =>
		getCustomers().get(order.customer)?.name ?? ``
	const columns: LedgerColumn<Order>[] = [
		{
			name: `day`,
			width: `9ch`,
			cell: (o) => spokenDay(o.at),
			tone: () => `soft`,
		},
		{ name: `order`, width: `6ch`, cell: (o) => o.id },
		{
			name: `customer`,
			width: `minmax(0, 1fr)`,
			cell: (o) => <SigilName name={nameOf(o)} />,
		},
		{
			name: `goods`,
			width: `7ch`,
			align: `end`,
			wide: true,
			cell: (o) => String(o.lines.reduce((sum, line) => sum + line.count, 0)),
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
	]
	return <LedgerTable label="orders" list={orderList} columns={columns} />
}

/** An order: whose, where to, what was in it and what it came to. */
function OrderSheet(props: { order: Order }): SpaElement {
	const getCustomers = useGetter(customerByIdSelector)
	const getGoods = useGetter(goodByIdSelector)
	const setChoice = useSetter(yardChoiceAtom)
	const { isActed } = useRecords(orderList)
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
			lead={`${props.order.state}, ${spokenDay(props.order.at)}`}
			facts={[
				[`customer`, <SigilName name={customer()?.name ?? ``} />],
				[`to`, customer()?.town ?? ``],
				[`goods`, moneyOf(subtotal())],
				[`delivery`, subtotal() >= FREE_FROM ? `free` : moneyOf(DELIVERY)],
				[`total`, <b>{moneyOf(props.order.total)}</b>],
			]}
			parts={[
				{
					heading: `what was in it`,
					body: (
						<LedgerTable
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
