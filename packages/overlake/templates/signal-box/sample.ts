/* cspell:disable -- invented services and what is asked of them */

/*
 * The sample: an invented day at some services, and requests that go on coming.
 * Nothing else here imports this file, so it can be deleted once `openLog` and
 * `arrive` have your own.
 */

import { getState, setState } from "atom.io"

import type { Level, Signal } from "./data.ts"
import { HOSTS, kindOf, METHODS, REGIONS, troubleOf } from "./data.ts"
import { signalLookedAtom } from "./errors.ts"
import { arrive, openLog } from "./page.ts"
import { FRESH, signalFind, signalLogAtom, signalViews } from "./state.ts"

/** When the log ends, unless it is live: always the same moment. */
const LOG_END = Date.UTC(2026, 11, 18, 16, 52, 4, 120)
/** How often a request arrives while the log is live, on average. */
const ARRIVAL = 700
/** Errors longer ago than this have been looked at already. */
const LOOKED = 12 * 60_000

/**
 * Open Signal box on the sample, as though for the first time. If it is live,
 * requests come until what this returns is called.
 */
export function openSample({ live = false } = {}): () => void {
	signalViews.reset()
	signalFind.reset()
	// What is there when it is opened did not come just now, and does not arrive.
	openLog(makeLog(1500, live ? Date.now() - FRESH : LOG_END))
	const log = getState(signalLogAtom)
	const end = log.at(-1)?.at ?? 0
	const looked: Record<string, number> = {}
	for (const signal of log) {
		if (troubleOf(signal) === `error` && signal.at < end - LOOKED)
			looked[kindOf(signal)] = signal.at
	}
	setState(signalLookedAtom, looked)

	let timer: ReturnType<typeof setTimeout> | undefined
	let arrivals = 0
	const next = (): void => {
		timer = setTimeout(
			() => {
				arrive({
					...makeSignal(arrivals++, Date.now(), 11),
					id: `live-${arrivals}`,
				})
				next()
			},
			ARRIVAL * (0.3 + Math.random() * 1.4),
		)
	}
	if (live) next()
	return () => {
		clearTimeout(timer)
	}
}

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
 * arguments make the same request, so the sample is the same each time.
 */
function makeSignal(n: number, at: number, seed: number): Signal {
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

/**
 * The log before it went live: `count` requests, oldest first, each up to
 * three seconds before the one after it.
 */
function makeLog(count: number, end: number, seed = 7): Signal[] {
	const log: Signal[] = []
	let at = end
	for (let n = 0; n < count; n++) {
		log.push(makeSignal(n, at, seed))
		at -= Math.round(200 + hash(n, 0, seed) * 2800)
	}
	return log.reverse()
}

/** A number from 0 to 1 that is the same each time it is asked for. */
function hash(x: number, y: number, seed: number): number {
	let h = Math.imul(x + 101, 374761393) ^ Math.imul(y + 101, 668265263)
	h = Math.imul(h ^ (seed + 1), 1274126177)
	h ^= h >>> 15
	h = Math.imul(h, 2246822519)
	h ^= h >>> 13
	return (h >>> 0) / 4294967296
}
