import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type { LedgerColumn } from "overlake/desk"
import {
	FrameColumn,
	LedgerTable,
	RecordSheet,
	SigilName,
	spokenDay,
} from "overlake/desk"

import type { Customer, Order } from "./data.ts"
import { moneyOf } from "./data.ts"
import { customerList, ordersAtom, spendingSelector } from "./state.ts"

/** The customers, and beside them the one that is open. */
export function CustomersBook(): SpaElement {
	return (
		<>
			<FrameColumn label="customers" weight={3}>
				<CustomersLedger />
			</FrameColumn>
			<FrameColumn
				of={customerList}
				weight={2}
				draw={(customer) => <CustomerSheet customer={customer} />}
			/>
		</>
	)
}

/** How long ago, in the largest whole unit that says it. */
function sinceOf(at: number): string {
	const days = Math.floor((Date.now() - at) / 86_400_000)
	if (days < 31) return days === 1 ? `1 day` : `${days} days`
	if (days < 365) {
		const months = Math.floor(days / 30)
		return months === 1 ? `a month` : `${months} months`
	}
	const years = Math.floor(days / 365)
	return years === 1 ? `a year` : `${years} years`
}

/** Every customer, those who have spent the most first. */
function CustomersLedger(): SpaElement {
	const getSpending = useGetter(spendingSelector)
	const of = (c: Customer): { spent: number; orders: number } =>
		getSpending().get(c.id) ?? { spent: 0, orders: 0 }
	const columns: LedgerColumn<Customer>[] = [
		{
			name: `name`,
			width: `minmax(12ch, 1fr)`,
			cell: (c) => <SigilName name={c.name} />,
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
	]
	return <LedgerTable label="customers" list={customerList} columns={columns} />
}

/** A customer: who, since when, and everything they have ordered. */
function CustomerSheet(props: { customer: Customer }): SpaElement {
	const getOrders = useGetter(ordersAtom)
	const getSpending = useGetter(spendingSelector)
	const orders = (): Order[] =>
		getOrders().filter((order) => order.customer === props.customer.id)
	const spent = (): { spent: number; orders: number } =>
		getSpending().get(props.customer.id) ?? { spent: 0, orders: 0 }
	return (
		<RecordSheet
			title={<SigilName name={props.customer.name} />}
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
						<LedgerTable
							label="their orders"
							rows={orders()}
							empty="Nothing yet."
							columns={[
								{
									name: `day`,
									width: `10ch`,
									cell: (order) => spokenDay(order.at),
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
