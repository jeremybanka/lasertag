import { hash } from "../../../src/random.ts"

/** How a request went, by the worst of its status and its time. */
type Level = `error` | `info` | `warn`

/** The parts of a request's time, in milliseconds, in the order they happen. */
export type Phases = {
	dns: number
	connect: number
	tls: number
	wait: number
	receive: number
}

/** One request that passed through the services: one line of the log. */
export type Signal = {
	id: string
	/** When it began, in milliseconds since the epoch. */
	at: number
	level: Level
	status: number
	method: string
	host: string
	path: string
	/** How long it took, in all, in milliseconds. */
	latency: number
	region: string
	bytes: number
	agent: string
	phases: Phases
}

export const HOSTS = [`api`, `auth`, `billing`, `edge`, `media`, `search`]
export const REGIONS = [`ams`, `fra`, `gru`, `hkg`, `iad`, `sfo`, `syd`]
export const METHODS = [`GET`, `POST`, `PUT`, `DELETE`]

const PATHS: Record<string, string[]> = {
	api: [
		`/v1/orders`,
		`/v1/orders/:id`,
		`/v1/stops`,
		`/v1/stops/:id/departures`,
		`/v1/lines`,
		`/v1/trips/:id`,
	],
	auth: [`/login`, `/logout`, `/token`, `/session`],
	billing: [`/invoices`, `/invoices/:id`, `/charges`, `/refunds`],
	edge: [`/`, `/assets/app.js`, `/assets/app.css`, `/health`],
	media: [`/photos/:id`, `/photos/:id/thumb`, `/upload`],
	search: [`/search`, `/suggest`],
}

const AGENTS = [
	`ridership-ios 4.2`,
	`ridership-android 4.2`,
	`firefox 140`,
	`safari 26`,
	`chrome 141`,
	`timetable-cron`,
]

const REASONS: Record<number, string> = {
	200: `ok`,
	201: `created`,
	204: `no content`,
	301: `moved permanently`,
	304: `not modified`,
	400: `bad request`,
	401: `unauthorized`,
	404: `not found`,
	429: `too many requests`,
	500: `internal server error`,
	502: `bad gateway`,
	503: `service unavailable`,
	504: `gateway timeout`,
}

/** What a status says, in words. */
export function reasonOf(status: number): string {
	return REASONS[status] ?? ``
}

function pick<T>(list: readonly T[], at: number): T {
	return list[Math.min(list.length - 1, Math.floor(at * list.length))] as T
}

/** A status, mostly fine, now and then not. */
function statusAt(roll: number, method: string): number {
	if (roll < 0.012) return pick([500, 502, 503, 504], roll / 0.012)
	if (roll < 0.05) return pick([400, 401, 404, 429], (roll - 0.012) / 0.038)
	if (roll < 0.09) return pick([301, 304], (roll - 0.05) / 0.04)
	if (method === `POST`) return 201
	if (method === `DELETE`) return 204
	return 200
}

/**
 * The `n`th request of the log made with `seed`, begun at `at`. The same
 * arguments make the same request, so the stories and their tests agree.
 */
export function makeSignal(n: number, at: number, seed: number): Signal {
	const roll = (k: number): number => hash(n, k, seed)
	const host = pick(HOSTS, roll(1))
	const path = pick(PATHS[host] ?? [`/`], roll(2)).replace(
		`:id`,
		String(1000 + Math.floor(roll(3) * 9000)),
	)
	const method =
		host === `edge` || host === `search` ? `GET` : pick(METHODS, roll(4) ** 1.8)
	const status = statusAt(roll(5), method)
	// Most are quick; a long tail is not, and a failing upstream is slowest.
	const tail = roll(6) ** 6
	const base = host === `search` ? 90 : host === `media` ? 140 : 40
	let latency = Math.round(base + roll(7) * 120 + tail * 3200)
	if (status === 504) latency = 10_000 + Math.round(roll(8) * 400)
	if (status === 304) latency = Math.round(latency / 3)
	const dns = Math.round(roll(9) * 12)
	const connect = Math.round(4 + roll(10) * 20)
	const tls = Math.round(8 + roll(11) * 30)
	const receive = Math.round(latency * (0.05 + roll(12) * 0.2))
	const wait = Math.max(1, latency - dns - connect - tls - receive)
	const level: Level =
		status >= 500 ? `error` : status >= 400 || latency >= 2000 ? `warn` : `info`
	return {
		id: `${seed}-${n}`,
		at,
		level,
		status,
		method,
		host,
		path,
		latency,
		region: pick(REGIONS, roll(13)),
		bytes:
			status === 204 || status === 304
				? 0
				: Math.round(200 + roll(14) ** 3 * 2_400_000),
		agent: pick(AGENTS, roll(15)),
		phases: { dns, connect, tls, wait, receive },
	}
}

/** When the log ends, unless it is live: a fixed moment, for the stories. */
export const LOG_END = Date.UTC(2026, 11, 18, 16, 52, 4, 120)

/**
 * The log before it went live: `count` requests, oldest first, each up to
 * three seconds before the one after it.
 */
export function makeLog(count: number, end = LOG_END, seed = 7): Signal[] {
	const log: Signal[] = []
	let at = end
	for (let n = 0; n < count; n++) {
		log.push(makeSignal(n, at, seed))
		at -= Math.round(200 + hash(n, 0, seed) * 2800)
	}
	return log.reverse()
}
