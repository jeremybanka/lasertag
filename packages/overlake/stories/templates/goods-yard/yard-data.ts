/* cspell:disable -- an invented shop, its goods and its customers */

import { hash } from "../../../src/random.ts"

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

type Line = { good: string; count: number }

export type Order = {
	id: string
	/** Days before today, 0 being today. */
	ago: number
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
	/** Days since they first ordered. */
	since: number
}

export const REVIEW_STATES = [`waiting`, `accepted`, `rejected`] as const
export type ReviewState = (typeof REVIEW_STATES)[number]

export type Review = {
	id: string
	ago: number
	customer: string
	good: string
	stars: number
	text: string
	state: ReviewState
}

/** Delivery, in cents, under the amount that has it free. */
export const DELIVERY = 495
export const FREE_FROM = 6000

const PLACES = [
	`Harbour East`,
	`Northfield`,
	`Ashby Junction`,
	`Kelso Road`,
	`Marrow Bridge`,
	`Saltings`,
	`Upper Wrenfold`,
	`Dunmere`,
	`Fallow Cross`,
	`Pell Street`,
	`Gorse Hill`,
	`Tollgate`,
]

const NAMED: [string, Kind, number][] = [
	[`Night mail to the north, print`, `prints`, 3800],
	[`Coast line in winter, print`, `prints`, 4200],
	[`The viaduct at dawn, print`, `prints`, 4500],
	[`Signal box at dusk, print`, `prints`, 3600],
	[`Last train home, print`, `prints`, 3400],
	[`Goods yard in rain, print`, `prints`, 4000],
	[`Platform 9, enamel sign`, `signs`, 5200],
	[`Mind the gap, enamel sign`, `signs`, 4600],
	[`Way out, enamel sign`, `signs`, 4400],
	[`Station name, made to order`, `signs`, 8900],
	[`Level crossing, enamel sign`, `signs`, 4800],
	[`Network map, 1962`, `maps`, 2900],
	[`Network map, today`, `maps`, 2400],
	[`Branch lines lost and found`, `maps`, 3200],
	[`Tube of the coast, folded`, `maps`, 1200],
	[`The night trains, a history`, `books`, 2600],
	[`Timetables as type`, `books`, 3400],
	[`Signals and their boxes`, `books`, 2800],
	[`A year of stations`, `books`, 3900],
	[`Platform mug, enamel`, `mugs`, 1600],
	[`Departures mug`, `mugs`, 1400],
	[`Night mail mug`, `mugs`, 1500],
	[`Ticket mug, two pack`, `mugs`, 2600],
	[`Station clock mug`, `mugs`, 1500],
]

const FIRST = [
	`Ana`,
	`Kofi`,
	`Lin`,
	`Priya`,
	`Tomás`,
	`Mei`,
	`Clara`,
	`Rafael`,
	`Ingrid`,
	`Yusuf`,
	`Wren`,
	`Pilar`,
	`Arjun`,
	`Kirra`,
	`Lars`,
	`Lucía`,
	`Noor`,
	`Emeka`,
	`Saoirse`,
	`Hana`,
]
const LAST = [
	`Ferreira`,
	`Mensah`,
	`Wei`,
	`Raman`,
	`Ortega`,
	`Tanaka`,
	`Novak`,
	`Lima`,
	`Solberg`,
	`Demir`,
	`Okafor`,
	`Anand`,
	`Rao`,
	`Jones`,
	`Holm`,
	`Ortiz`,
]

const SAID: [stars: number, text: string][] = [
	[5, `Framed it the day it came. The blues are exactly as on screen.`],
	[5, `Bought two, one for my father. He hasn't stopped talking about it.`],
	[4, `Lovely print, though the tube it came in was a little crushed.`],
	[5, `Heavy, properly enamelled, and the lettering is crisp.`],
	[3, `Nice enough, but smaller than I expected from the pictures.`],
	[2, `Took three weeks to arrive and nobody answered my mail.`],
	[1, `Arrived chipped at one corner. Still waiting on a reply.`],
	[4, `Good mug. The glaze on the handle is a bit thin.`],
	[5, `The map is wonderful: I keep finding lines I never knew about.`],
	[4, `A beautiful book, if a little dry in the middle chapters.`],
	[3, `The colors are darker than the photo.`],
	[5, `Made to order with our station's name and it's perfect.`],
	[2, `The print was fine but the frame I ordered with it never came.`],
	[5, `Third order now. Always well packed.`],
]

export type Yard = {
	goods: Good[]
	customers: Customer[]
	orders: Order[]
	reviews: Review[]
}

/** The whole shop, made the same way every time. */
export function makeYard(seed = 5): Yard {
	const roll = (n: number, k: number): number => hash(n, k, seed)
	const goods: Good[] = NAMED.map(([name, kind, price], n) => ({
		id: `G${String(n + 1).padStart(3, `0`)}`,
		name,
		kind,
		price,
		stock: roll(n, 1) < 0.12 ? 0 : Math.floor(roll(n, 2) ** 1.6 * 140),
		sold: 0,
	}))
	const customers: Customer[] = []
	for (let n = 0; n < 64; n++) {
		const first = FIRST[Math.floor(roll(n, 3) * FIRST.length)] ?? `Ana`
		const last = LAST[Math.floor(roll(n, 4) * LAST.length)] ?? `Holm`
		const name = `${first} ${last}`
		if (customers.some((customer) => customer.name === name)) continue
		const since = Math.floor(roll(n, 5) * 700)
		customers.push({
			id: `C${String(customers.length + 1).padStart(3, `0`)}`,
			name,
			town: PLACES[Math.floor(roll(n, 6) * PLACES.length)] ?? `Saltings`,
			group: since < 40 ? `new` : `regular`,
			since,
		})
	}
	const orders: Order[] = []
	for (let n = 0; n < 320; n++) {
		const ago = Math.floor(roll(n, 8) ** 1.3 * 60)
		const customer =
			customers[Math.floor(roll(n, 9) ** 1.5 * customers.length)]?.id ?? `C001`
		const lines: Line[] = []
		const count = 1 + Math.floor(roll(n, 10) ** 2 * 4)
		for (let l = 0; l < count; l++) {
			const good = goods[Math.floor(roll(n * 7 + l, 11) * goods.length)]
			if (good === undefined || lines.some((line) => line.good === good.id))
				continue
			lines.push({ good: good.id, count: roll(n * 7 + l, 12) < 0.8 ? 1 : 2 })
			if (ago < 30) good.sold += 1
		}
		const subtotal = lines.reduce(
			(sum, line) =>
				sum +
				(goods.find((good) => good.id === line.good)?.price ?? 0) * line.count,
			0,
		)
		const state: OrderState =
			roll(n, 13) < 0.05
				? `cancelled`
				: ago < 2
					? `ordered`
					: ago < 5
						? roll(n, 14) < 0.5
							? `ordered`
							: `shipped`
						: ago < 9
							? `shipped`
							: `delivered`
		orders.push({
			id: String(5320 - n),
			ago,
			customer,
			lines,
			state,
			total: subtotal + (subtotal >= FREE_FROM ? 0 : DELIVERY),
		})
	}
	orders.sort((a, b) => a.ago - b.ago || Number(b.id) - Number(a.id))
	// Lapsed is a regular who has not ordered for a month and a half.
	for (const customer of customers) {
		if (customer.group === `new`) continue
		const last =
			orders.find((order) => order.customer === customer.id)?.ago ?? Infinity
		customer.group = last > 45 ? `lapsed` : `regular`
	}
	const reviews: Review[] = []
	for (let n = 0; n < 72; n++) {
		const [stars, text] =
			SAID[Math.floor(roll(n, 15) * SAID.length)] ?? SAID[0]!
		const ago = Math.floor(roll(n, 16) ** 1.4 * 45)
		reviews.push({
			id: `R${String(n + 1).padStart(3, `0`)}`,
			ago,
			customer:
				customers[Math.floor(roll(n, 17) * customers.length)]?.id ?? `C001`,
			good: goods[Math.floor(roll(n, 18) * goods.length)]?.id ?? `G001`,
			stars,
			text,
			state:
				ago < 6
					? `waiting`
					: stars <= 1 && roll(n, 19) < 0.5
						? `rejected`
						: `accepted`,
		})
	}
	reviews.sort((a, b) => a.ago - b.ago)
	return { goods, customers, orders, reviews }
}

/** An amount in cents, as the shop writes it. */
export function moneyOf(cents: number): string {
	return `€${(cents / 100).toFixed(2)}`
}

/** A day so many days before today, as the ledger says it. */
export function agoOf(ago: number): string {
	if (ago === 0) return `today`
	if (ago === 1) return `yesterday`
	const day = new Date(Date.UTC(2026, 11, 18 - ago))
	return `${day.getUTCDate()} ${[`jan`, `feb`, `mar`, `apr`, `may`, `jun`, `jul`, `aug`, `sep`, `oct`, `nov`, `dec`][day.getUTCMonth()]}`
}
