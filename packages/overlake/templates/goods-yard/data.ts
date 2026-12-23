export const KINDS = [`prints`, `signs`, `maps`, `books`, `mugs`] as const
export type Kind = (typeof KINDS)[number]

export type Good = {
	id: string
	name: string
	kind: Kind
	/** In cents. */
	price: number
	stock: number
	/** How many sold in the last thirty days. */
	sold: number
}

export const ORDER_STATES = [
	`ordered`,
	`shipped`,
	`delivered`,
	`cancelled`,
] as const
export type OrderState = (typeof ORDER_STATES)[number]

export type Line = {
	/** A good, by its id. */
	good: string
	count: number
}

export type Order = {
	id: string
	/** When it was made, in milliseconds since the epoch. */
	at: number
	/** Whose it is, by their id. */
	customer: string
	lines: Line[]
	state: OrderState
	/** In cents, the goods and the delivery. */
	total: number
}

export const GROUPS = [`new`, `regular`, `lapsed`] as const
type Group = (typeof GROUPS)[number]

export type Customer = {
	id: string
	name: string
	town: string
	group: Group
	/** When they first ordered, in milliseconds since the epoch. */
	since: number
}

export const REVIEW_STATES = [`waiting`, `accepted`, `rejected`] as const
export type ReviewState = (typeof REVIEW_STATES)[number]

export type Review = {
	id: string
	/** When it was written, in milliseconds since the epoch. */
	at: number
	customer: string
	good: string
	stars: number
	text: string
	state: ReviewState
}

/** Delivery, in cents, under the amount that has it free. */
export const DELIVERY = 495
export const FREE_FROM = 6000

/** Fewer than this many left, and a good is running low. */
export const LOW = 12

/** An amount in cents, as the shop writes it. */
export function moneyOf(cents: number): string {
	return `€${(cents / 100).toFixed(2)}`
}
