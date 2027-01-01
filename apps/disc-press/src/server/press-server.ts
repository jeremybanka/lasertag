/** What the page asks of the server, and all that it is told. */
import { timingSafeEqual } from "node:crypto"
import { createReadStream } from "node:fs"
import { stat } from "node:fs/promises"
import type { IncomingMessage, Server, ServerResponse } from "node:http"
import { createServer } from "node:http"
import { isIP } from "node:net"
import path from "node:path"
import { pipeline } from "node:stream/promises"

import type { Disc } from "../model/disc.ts"
import { broughtUp } from "../model/disc.ts"
import type { Listed } from "../model/folder.ts"
import { folderFault } from "../model/folder.ts"
import type {
	DiscCard,
	PressOrder,
	PressState,
	SavedDisc,
} from "../model/protocol.ts"
import type { Burner } from "./burner.ts"
import { fileName } from "./burner-away.ts"
import { FRAME_HEIGHTS, openFootage, reasonOf } from "./footage.ts"
import { openPress } from "./press.ts"
import { isId, openStore } from "./store.ts"
import type { Store } from "./store.ts"
import type { Run } from "./tools.ts"

const TYPES: Readonly<Record<string, string>> = {
	".css": `text/css; charset=utf-8`,
	".html": `text/html; charset=utf-8`,
	".iso": `application/octet-stream`,
	".jpg": `image/jpeg`,
	".js": `text/javascript; charset=utf-8`,
	".json": `application/json; charset=utf-8`,
	".mp4": `video/mp4`,
	".png": `image/png`,
	".svg": `image/svg+xml`,
	".webp": `image/webp`,
	".woff2": `font/woff2`,
}

/** The most that a disc or a plate may weigh. */
const HEAVY = 24_000_000

/** An answer that is not the one hoped for, and why. */
class Refusal extends Error {
	readonly status: number
	constructor(status: number, why: string) {
		super(why)
		this.status = status
	}
}

export type PressConfig = {
	/** Where it keeps things. */
	data: string
	/** The built page, if it serves one. */
	page?: string | undefined
	/** What a browser has to know, as the user `press`. */
	password?: string | undefined
	run: Run
	missing: readonly string[]
	burner: (tools: {
		store: Store
		changed: () => void
		pressingOf: (digest: string) => string | undefined
	}) => Burner | Promise<Burner>
}

export async function pressServer(config: PressConfig): Promise<{
	server: Server
	close: () => void
	/** Whether a drive in this machine is writing. */
	writing: () => boolean
}> {
	const { page, password, run } = config
	const store = await openStore(config.data)
	const listeners = new Set<ServerResponse>()
	let telling: ReturnType<typeof setTimeout> | undefined
	/** Tell every page, though not more than a few times a second. */
	const changed = (): void => {
		telling ??= setTimeout(() => {
			telling = undefined
			void state().then((now) => {
				for (const listener of listeners) tell(listener, now)
			})
		}, 150)
	}

	const discs = new Map<string, SavedDisc>()
	for (const file of await store.list(`discs`)) {
		const saved = await store.readJson<SavedDisc>(`discs`, file)
		if (saved !== undefined)
			discs.set(saved.disc.id, { ...saved, disc: broughtUp(saved.disc) })
	}
	const shelf = await openFootage(store, run, changed)
	const press = await openPress(store, shelf, run, changed)
	const burner = await config.burner({
		store,
		changed,
		pressingOf: (digest) =>
			press.all().find(({ id }) => press.get(id)?.digest === digest)?.id,
	})

	async function state(): Promise<PressState> {
		return {
			discs: [...discs.values()]
				.map(({ changed: at, disc }): DiscCard => ({
					id: disc.id,
					name: disc.name,
					changed: at,
				}))
				.sort((a, b) => b.changed - a.changed),
			footage: shelf.all(),
			pressings: press.all(),
			drives: burner.drives(),
			burns: burner.burns(),
			room: await store.room(),
			missing: [...config.missing],
			drivesError: burner.error(),
			now: Date.now(),
		}
	}

	const allowed = (request: IncomingMessage): boolean => {
		if (password === undefined) return true
		const [kind, said = ``] = (request.headers.authorization ?? ``).split(` `)
		if (kind !== `Basic`) return false
		const given = Buffer.from(said, `base64`)
		const wanted = Buffer.from(`press:${password}`)
		return given.length === wanted.length && timingSafeEqual(given, wanted)
	}

	/** Each thing that can be asked: a method, and a path with an id in it. */
	const routes: [
		method: string,
		path: RegExp,
		answer: (
			id: string,
			request: IncomingMessage,
			response: ServerResponse,
			url: URL,
		) => Promise<unknown>,
	][] = [
		[`GET`, /^\/api\/state$/, () => state()],
		[
			`GET`,
			/^\/api\/events$/,
			async (_id, _request, response) => {
				response.writeHead(200, {
					"content-type": `text/event-stream`,
					"cache-control": `no-store`,
					// A proxy that waits for the end would wait forever.
					"x-accel-buffering": `no`,
				})
				listeners.add(response)
				response.on(`close`, () => listeners.delete(response))
				tell(response, await state())
				return ANSWERED
			},
		],
		[
			`GET`,
			/^\/api\/discs\/(\w+)$/,
			async (id) => discs.get(id) ?? refuse(404, `there is no such disc`),
		],
		[
			`PUT`,
			/^\/api\/discs\/(\w+)$/,
			async (id, request) => {
				const { disc, edition } = await readJson<SavedDisc>(request)
				if (!isDisc(disc) || disc.id !== id) refuse(400, `that is not a disc`)
				const now = discs.get(id)
				if ((now?.edition ?? 0) !== edition)
					refuse(409, `the disc was changed somewhere else`)
				const saved = {
					// A page that was open from before may send one as it was.
					disc: broughtUp(disc),
					edition: edition + 1,
					changed: Date.now(),
				}
				discs.set(id, saved)
				await store.writeJson(saved, `discs`, `${id}.json`)
				changed()
				return { edition: saved.edition }
			},
		],
		[
			`DELETE`,
			/^\/api\/discs\/(\w+)$/,
			async (id) => {
				if (!discs.delete(id)) return {}
				await store.remove(`discs`, `${id}.json`)
				changed()
				return {}
			},
		],
		[
			`POST`,
			/^\/api\/footage$/,
			async (_id, request) => {
				const { bytes, name } = arriving(request)
				if (bytes > (await store.room()).free)
					refuse(507, `there is no room for it`)
				return shelf.add(name, request)
			},
		],
		[
			`DELETE`,
			/^\/api\/footage\/(\w+)$/,
			async (id) => {
				const used = [...discs.values()].find(({ disc }) =>
					disc.tracks.some(({ footage }) => footage === id),
				)
				if (used !== undefined) refuse(409, `it is on ${used.disc.name}`)
				await shelf.remove(id)
				return {}
			},
		],
		[
			`GET`,
			/^\/api\/footage\/(\w+)\/frame$/,
			async (id, request, response, url) => {
				const at = Number(url.searchParams.get(`at`))
				const height = Number(url.searchParams.get(`high`))
				if (!Number.isFinite(at)) refuse(400, `a frame is at a time`)
				if (!FRAME_HEIGHTS.some((each) => each === height))
					refuse(400, `a frame is ${FRAME_HEIGHTS.join(`, `)} high`)
				if (shelf.get(id) === undefined) refuse(404, `there is no such footage`)
				const file = await shelf.frame(id, at, height)
				return sendFile(request, response, file, `max-age=31536000, immutable`)
			},
		],
		[
			`GET`,
			/^\/api\/footage\/(\w+)\/preview$/,
			async (id, request, response) => {
				if (shelf.get(id)?.preview !== 1) refuse(404, `it is not made yet`)
				return sendFile(request, response, shelf.preview(id), `max-age=3600`)
			},
		],
		[
			`POST`,
			/^\/api\/plates$/,
			async (_id, request) => ({
				id: await press.addPlate(await read(request)),
			}),
		],
		[
			`POST`,
			/^\/api\/pressings$/,
			async (_id, request) => {
				const order = await readJson<PressOrder>(request)
				if (!isDisc(order.disc) || !isOrder(order))
					refuse(400, `that is not a disc`)
				if (config.missing.some((name) => name !== `xorriso`))
					refuse(503, `the server has no ${config.missing.join(`, `)}`)
				return press.press(order)
			},
		],
		[
			`POST`,
			/^\/api\/images$/,
			async (_id, request) => {
				const { bytes, name } = arriving(request)
				if (bytes > (await store.room()).free)
					refuse(507, `there is no room for it`)
				return press.takeImage(name, request)
			},
		],
		[
			`POST`,
			/^\/api\/folders$/,
			async (_id, request) => {
				if (config.missing.includes(`genisoimage`))
					refuse(503, `the server has no genisoimage`)
				const { bytes, name } = arriving(request)
				const long = Number(request.headers[`x-listing`])
				if (!(Number.isSafeInteger(long) && long > 0 && long < HEAVY))
					refuse(400, `it does not say what is in it`)
				// Twice over, since the image is made from a copy of all of it.
				if (bytes * 2.1 > (await store.room()).free)
					refuse(507, `there is no room for it`)
				return press.takeFolder(name, request, long, (said) =>
					readListing(said, bytes - long),
				)
			},
		],
		[
			`DELETE`,
			/^\/api\/pressings\/(\w+)$/,
			async (id) => {
				const used = burner
					.burns()
					.some(
						({ pressing, state: now }) =>
							pressing === id && now !== `done` && now !== `failed`,
					)
				if (used) refuse(409, `it is being burned`)
				await press.remove(id)
				return {}
			},
		],
		[
			`GET`,
			/^\/api\/pressings\/(\w+)\/image$/,
			async (id, request, response) => {
				const pressing = press.get(id)
				if (pressing?.state !== `ready`) refuse(404, `there is no such image`)
				response.setHeader(
					`content-disposition`,
					`attachment; filename="${fileName(pressing.name)}"`,
				)
				return sendFile(request, response, press.image(id), `no-store`)
			},
		],
		[
			`POST`,
			/^\/api\/burns$/,
			async (_id, request) => {
				const { drive, pressing: id } = await readJson<{
					drive: string
					pressing: string
				}>(request)
				const pressing = isId(id) ? press.get(id) : undefined
				if (pressing?.state !== `ready` || pressing.digest === undefined)
					refuse(409, `it is not pressed yet`)
				const { bytes, digest, name } = pressing
				const image = {
					pressing: id,
					name,
					bytes,
					digest,
					file: press.image(id),
				}
				return burner.burn(image, `${drive}`)
			},
		],
		[
			`DELETE`,
			/^\/api\/burns\/([\w-]+)$/,
			async (id) => {
				await burner.cancel(id)
				return {}
			},
		],
	]

	const answer = async (
		request: IncomingMessage,
		response: ServerResponse,
	): Promise<void> => {
		const url = new URL(request.url ?? `/`, `http://press`)
		const method = request.method ?? `GET`
		response.setHeader(`x-content-type-options`, `nosniff`)
		if (url.pathname === `/health`) {
			const well = config.missing.length === 0 && burner.error() === undefined
			send(response, well ? 200 : 503, {
				status: well ? `ok` : `degraded`,
				missing: config.missing,
				drives: burner.error() ?? `ok`,
			})
			return
		}
		if (!allowed(request)) {
			response.setHeader(`www-authenticate`, `Basic realm="disc press"`)
			refuse(401, `it needs the password`)
		}
		// With no password, only its own address will do: a name could be any
		// site's, that has been pointed at this machine.
		if (password === undefined && !isPlainHost(request.headers.host))
			refuse(403, `it needs a password to have a name`)
		// Another site's page cannot be let do anything with a browser's password.
		const { host, origin } = request.headers
		if (
			method !== `GET` &&
			origin !== undefined &&
			new URL(origin).host !== host
		)
			refuse(403, `that came from another page`)
		for (const [way, pattern, work] of routes) {
			const found = method === way ? pattern.exec(url.pathname) : null
			if (found === null) continue
			const said = await work(found[1] ?? ``, request, response, url)
			if (said !== ANSWERED) send(response, 200, said)
			return
		}
		if (url.pathname.startsWith(`/api/`) || method !== `GET`)
			refuse(404, `there is nothing there`)
		if (page === undefined) refuse(404, `the page is not built`)
		const asked = path.normalize(decodeURIComponent(url.pathname))
		const file = path.join(page, asked === `/` ? `index.html` : asked)
		if (!file.startsWith(path.resolve(page) + path.sep))
			refuse(404, `there is nothing there`)
		const lasting = asked.startsWith(`/assets/`)
		await sendFile(
			request,
			response,
			file,
			lasting ? `max-age=31536000, immutable` : `no-cache`,
		)
	}

	const server = createServer((request, response) => {
		answer(request, response).catch((error: unknown) => {
			if (response.headersSent) {
				response.destroy()
				return
			}
			const status =
				error instanceof Refusal
					? error.status
					: (error as NodeJS.ErrnoException).code === `ENOENT`
						? 404
						: 400
			send(response, status, { error: reasonOf(error) })
		})
	})
	// A film takes as long as it takes to arrive.
	server.requestTimeout = 0
	return {
		server,
		writing: () => burner.writing(),
		close: () => {
			clearTimeout(telling)
			burner.close()
			press.close()
			shelf.close()
			for (const listener of listeners) listener.end()
			server.close()
			server.closeAllConnections()
		},
	}
}

/** Said by an answer that has been sent already. */
const ANSWERED = Symbol(`answered`)

function refuse(status: number, why: string): never {
	throw new Refusal(status, why)
}

function send(response: ServerResponse, status: number, body: unknown): void {
	response.writeHead(status, {
		"content-type": TYPES[`.json`],
		"cache-control": `no-store`,
	})
	response.end(JSON.stringify(body))
}

function tell(response: ServerResponse, state: PressState): void {
	response.write(`data: ${JSON.stringify(state)}\n\n`)
}

async function read(request: IncomingMessage): Promise<Buffer> {
	const chunks: Buffer[] = []
	let bytes = 0
	for await (const chunk of request) {
		bytes += (chunk as Buffer).length
		if (bytes > HEAVY) refuse(413, `that is too much`)
		chunks.push(chunk as Buffer)
	}
	return Buffer.concat(chunks)
}

async function readJson<T>(request: IncomingMessage): Promise<T> {
	try {
		return JSON.parse((await read(request)).toString(`utf8`)) as T
	} catch (error) {
		if (error instanceof Refusal) throw error
		return refuse(400, `that could not be read`)
	}
}

/** What a file that is on its way is called, and how much of it there is. */
function arriving({ headers }: IncomingMessage): {
	name: string
	bytes: number
} {
	return {
		name: decodeURIComponent(`${headers[`x-name`] ?? ``}`),
		bytes: Number(headers[`content-length`] ?? 0),
	}
}

/** What is in a folder, if every file of it can be on a disc by its name. */
function readListing(said: string, bytes: number): Listed[] {
	const files = JSON.parse(said) as Listed[]
	const sound =
		Array.isArray(files) &&
		files.every(
			(file) =>
				typeof file.path === `string` &&
				Number.isSafeInteger(file.bytes) &&
				file.bytes >= 0 &&
				Number.isFinite(file.changed),
		)
	if (!sound) refuse(400, `it does not say what is in it`)
	const fault = folderFault(files)
	if (fault !== undefined) refuse(400, fault)
	if (files.reduce((sum, file) => sum + file.bytes, 0) !== bytes)
		refuse(400, `the folder is not what it says it is`)
	return files
}

/** An address, or `localhost`, and not a name that somebody gave it. */
function isPlainHost(host = ``): boolean {
	const name = host.replace(/:\d+$/, ``).replace(/^\[|\]$/g, ``)
	return name === `localhost` || isIP(name) !== 0
}

/** Enough to know that it was a disc press that made it. */
function isDisc(disc: Disc | undefined): disc is Disc {
	return (
		isId(disc?.id) &&
		typeof disc.name === `string` &&
		(disc.shape === `wide` || disc.shape === `square`) &&
		/^#[0-9a-f]{6}$/i.test(disc.highlight?.color) &&
		Array.isArray(disc.menus) &&
		Array.isArray(disc.tracks) &&
		disc.tracks.every(
			({ footage, from, to }) =>
				isId(footage) && Number.isFinite(from) && Number.isFinite(to),
		)
	)
}

/**
 * Whether all that goes into a program's arguments is what it should be: these
 * are numbers, and nothing else that a string could say.
 */
function isOrder({ cues, menus }: PressOrder): boolean {
	const areNumbers = (...values: unknown[]): boolean =>
		values.every((value) => Number.isFinite(value))
	return (
		typeof cues === `object` &&
		Object.values(menus).every((layers) =>
			layers.every((layer) => {
				if (`plate` in layer) return isId(layer.plate)
				const { box, clip } = layer
				return areNumbers(
					...[box.x, box.y, box.width, box.height, clip.at, clip.to],
				)
			}),
		)
	)
}

/** Send a file, or the part of it that is asked for, as a player does. */
async function sendFile(
	request: IncomingMessage,
	response: ServerResponse,
	file: string,
	cache: string,
): Promise<typeof ANSWERED> {
	const about = await stat(file)
	if (!about.isFile()) refuse(404, `there is nothing there`)
	const range = /^bytes=(\d*)-(\d*)$/.exec(request.headers.range ?? ``)
	let from = 0
	let to = about.size - 1
	if (range !== null && (range[1] !== `` || range[2] !== ``)) {
		if (range[1] === ``) from = Math.max(0, about.size - Number(range[2]))
		else {
			from = Number(range[1])
			if (range[2] !== ``) to = Math.min(to, Number(range[2]))
		}
		if (from > to) {
			response.setHeader(`content-range`, `bytes */${about.size}`)
			refuse(416, `it is not that long`)
		}
		response.statusCode = 206
		response.setHeader(`content-range`, `bytes ${from}-${to}/${about.size}`)
	}
	response.setHeader(`accept-ranges`, `bytes`)
	response.setHeader(`cache-control`, cache)
	response.setHeader(`content-length`, about.size === 0 ? 0 : to - from + 1)
	response.setHeader(
		`content-type`,
		TYPES[path.extname(file)] ?? `application/octet-stream`,
	)
	if (about.size === 0) response.end()
	else
		// A browser that has seen enough hangs up, which is no fault.
		await pipeline(
			createReadStream(file, { start: from, end: to }),
			response,
		).catch(() => {})
	return ANSWERED
}
