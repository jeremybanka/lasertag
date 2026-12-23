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

/**
 * The services, in the order the board and the map have them. A request to a
 * service that is not here is in the log, and on neither of those.
 */
export const HOSTS = [`api`, `auth`, `billing`, `edge`, `media`, `search`]
export const REGIONS = [`ams`, `fra`, `gru`, `hkg`, `iad`, `sfo`, `syd`]
export const METHODS = [`GET`, `POST`, `PUT`, `DELETE`]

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

/**
 * How a request failed, if it did. This is the one place that says so: the
 * rows, the board, the map, the errors and `levelOf` all ask it.
 */
export function troubleOf(signal: Signal): `error` | `warn` | undefined {
	if (signal.status >= 500) return `error`
	if (signal.status >= 400) return `warn`
	return undefined
}

/** Whether a request took too long: more than two seconds. */
export function isSlow(signal: Signal): boolean {
	return signal.latency > 2000
}

/** How a request went, by how it failed and how long it took. */
export type Level = `error` | `info` | `warn`
export function levelOf(signal: Signal): Level {
	return troubleOf(signal) ?? (isSlow(signal) ? `warn` : `info`)
}

export function kindOf(signal: Signal): string {
	return `${signal.host} ${signal.status}`
}

const CLOCK = new Intl.DateTimeFormat(`en-GB`, {
	hour: `2-digit`,
	minute: `2-digit`,
	second: `2-digit`,
	fractionalSecondDigits: 3,
	hour12: false,
	timeZone: `UTC`,
})

/** A moment as the log writes it: to the millisecond, in UTC. */
export function clockOf(at: number): string {
	return CLOCK.format(at)
}

/** The same, to the second. */
export function secondOf(at: number): string {
	return clockOf(at).slice(0, 8)
}

/** The same, to the minute. */
export function minuteOf(at: number): string {
	return clockOf(at).slice(0, 5)
}

/** A time as long as it took, in the fewest figures that say it. */
export function spanOf(ms: number): string {
	if (ms < 1000) return `${ms} ms`
	return `${(ms / 1000).toFixed(ms < 10_000 ? 2 : 1)} s`
}

/** How much was sent, in the fewest figures that say it. */
export function sizeOf(bytes: number): string {
	if (bytes === 0) return `none`
	if (bytes < 1024) return `${bytes} B`
	if (bytes < 1024 ** 2) return `${(bytes / 1024).toFixed(1)} kB`
	return `${(bytes / 1024 ** 2).toFixed(2)} MB`
}
