/** The server whole, with programs that stand in for the real ones. */
import assert from "node:assert/strict"
import { mkdtemp, readdir, readFile, rm, writeFile } from "node:fs/promises"
import { createServer, request } from "node:http"
import type { AddressInfo } from "node:net"
import { tmpdir } from "node:os"
import path from "node:path"
import type { TestContext } from "node:test"
import { test } from "node:test"

import type { Disc } from "../../src/model/disc.ts"
import type {
	Burn,
	Footage,
	Pressing,
	PressOrder,
	PressState,
} from "../../src/model/protocol.ts"
import { burnerAway } from "../../src/server/burner-away.ts"
import { burnerHere } from "../../src/server/burner-here.ts"
import { boxesPng } from "../../src/server/png.ts"
import type { PressConfig } from "../../src/server/press-server.ts"
import { pressServer } from "../../src/server/press-server.ts"
import { standIns } from "../stand-ins.ts"
import { sampleDisc, sampleImage, wrapFolder } from "./sample.ts"

async function open(
	t: TestContext,
	more: Partial<PressConfig> = {},
	inDrive: `absent` | `blank` | `written` = `blank`,
) {
	const folder = await mkdtemp(path.join(tmpdir(), `disc-press-test-`))
	const drive = path.join(folder, `drive.img`)
	await writeFile(drive, ``)
	const programs = standIns()
	programs.media.state = inDrive
	const start = async () => {
		const { close, server, writing } = await pressServer({
			data: path.join(folder, `data`),
			run: programs.run,
			missing: [],
			burner: ({ changed, store }) =>
				burnerHere({
					store,
					run: programs.run,
					changed,
					devices: [`stdio:${drive}`],
				}),
			...more,
		})
		await new Promise<void>((ready) => server.listen(0, `127.0.0.1`, ready))
		return {
			close,
			writing,
			url: `http://127.0.0.1:${(server.address() as AddressInfo).port}`,
		}
	}
	let now = await start()
	t.after(async () => {
		now.close()
		await rm(folder, { recursive: true, force: true, maxRetries: 5 })
	})
	const send = (
		method: string,
		route: string,
		body?: unknown,
		headers: Record<string, string> = {},
	): Promise<Response> =>
		fetch(now.url + route, {
			method,
			headers,
			...(body === undefined
				? {}
				: {
						body: Buffer.isBuffer(body)
							? new Uint8Array(body)
							: JSON.stringify(body),
					}),
		})
	const ask = async <T>(
		method: string,
		route: string,
		body?: unknown,
	): Promise<T> => {
		const answer = await send(method, route, body)
		const said = (await answer.json()) as T & { error?: string }
		assert.ok(answer.ok, said.error)
		return said
	}
	return {
		...programs,
		folder,
		drive,
		send,
		ask,
		url: () => now.url,
		writing: () => now.writing(),
		again: async () => {
			now.close()
			now = await start()
		},
		until: async <T>(
			find: (state: PressState) => T | undefined,
		): Promise<T> => {
			for (let tries = 0; tries < 200; tries++) {
				const found = find(await ask<PressState>(`GET`, `/api/state`))
				if (found !== undefined) return found
				await new Promise((next) => setTimeout(next, 25))
			}
			throw new Error(`it never came`)
		},
	}
}
type Press = Awaited<ReturnType<typeof open>>

/** The sample disc, on footage that the server has. */
async function order({ ask, send, until }: Press): Promise<PressOrder> {
	const ids: string[] = []
	for (const name of [`day.mp4`, `night.mp4`]) {
		const answer = await send(`POST`, `/api/footage`, Buffer.from(name), {
			"x-name": encodeURIComponent(name),
		})
		ids.push(((await answer.json()) as Footage).id)
	}
	await until(({ footage }) =>
		footage.length === 2 && footage.every(({ preview }) => preview === 1)
			? true
			: undefined,
	)
	const disc = sampleDisc()
	for (const [at, track] of disc.tracks.entries()) track.footage = ids[at]!
	const { id } = await ask<{ id: string }>(
		`POST`,
		`/api/plates`,
		boxesPng(4, 4, [], [1, 2, 3, 255]),
	)
	return {
		disc,
		menus: {
			main: [{ plate: id }],
			scenes: [
				{ plate: id },
				{
					clip: { track: `day`, at: 20, to: 24 },
					box: { x: 56, y: 66, width: 180, height: 120 },
				},
			],
		},
		cues: { cue1: id },
	}
}
const pressed = async (press: Press, sent: PressOrder): Promise<Pressing> => {
	const { id } = await press.ask<Pressing>(`POST`, `/api/pressings`, sent)
	return press.until(({ pressings }) =>
		pressings.find((each) => each.id === id && each.state !== `pressing`),
	)
}

test(`a disc is saved, and is there when the server starts again`, async (t) => {
	const press = await open(t)
	const disc: Disc = sampleDisc()
	await press.ask(`PUT`, `/api/discs/disc1`, { disc, edition: 0 })
	const late = await press.send(`PUT`, `/api/discs/disc1`, { disc, edition: 0 })
	assert.equal(late.status, 409)
	await press.again()
	const kept = await press.ask<{ disc: Disc; edition: number }>(
		`GET`,
		`/api/discs/disc1`,
	)
	assert.deepEqual([kept.disc, kept.edition], [disc, 1])
	await press.ask(`DELETE`, `/api/discs/disc1`)
	assert.equal((await press.send(`GET`, `/api/discs/disc1`)).status, 404)
})

test(`a disc is pressed, and pressing it again does nothing twice`, async (t) => {
	const press = await open(t)
	const sent = await order(press)
	const first = await pressed(press, sent)
	assert.equal(first.state, `ready`, first.error)
	const encodings = (): number =>
		press.ran.filter((args) => args.at(-1)?.endsWith(`.making`)).length
	assert.equal(encodings(), 2)
	assert.equal((await pressed(press, sent)).id, first.id)

	// A new name is a new image, but its tracks are the ones it has.
	const named = await pressed(press, {
		...sent,
		disc: { ...sent.disc, name: `Another` },
	})
	assert.notEqual(named.id, first.id)
	assert.equal(encodings(), 2)

	const image = await press.send(`GET`, `/api/pressings/${named.id}/image`)
	assert.equal(await image.text(), `image of ANOTHER`)
	assert.match(image.headers.get(`content-disposition`)!, /Another\.iso/)
	const part = await press.send(
		`GET`,
		`/api/pressings/${named.id}/image`,
		undefined,
		{ range: `bytes=0-4` },
	)
	assert.deepEqual([part.status, await part.text()], [206, `image`])
})

test(`a disc that no player could play is not pressed`, async (t) => {
	const press = await open(t)
	const sent = await order(press)
	const lost = structuredClone(sent)
	lost.disc.menus[0]!.items[1]!.goal = { track: `gone`, chapter: 0 }
	const answer = await press.send(`POST`, `/api/pressings`, lost)
	assert.equal(answer.status, 400)
	// Nor is one whose numbers are not numbers: they go to a program.
	const sly = structuredClone(sent) as PressOrder & { menus: any }
	sly.menus.scenes[1].box.x = `0,movie=/etc/passwd`
	assert.equal((await press.send(`POST`, `/api/pressings`, sly)).status, 400)
	for (const id of [`../../secret`, `disc1/../..`])
		assert.notEqual(
			(
				await press.send(
					`GET`,
					`/api/footage/${encodeURIComponent(id)}/preview`,
				)
			).status,
			200,
		)
})

test(`one that is stopped is gone, and one cut short says so`, async (t) => {
	const press = await open(t)
	const sent = await order(press)
	let free = (): void => {}
	press.hold.until = new Promise((done) => (free = done))
	const { id } = await press.ask<Pressing>(`POST`, `/api/pressings`, sent)
	await press.until(({ pressings: [now] }) =>
		now?.step === `encoding day` && now.progress > 0 ? now : undefined,
	)
	await press.again()
	const [cut] = (await press.ask<PressState>(`GET`, `/api/state`)).pressings
	assert.deepEqual([cut?.id, cut?.state], [id, `failed`])
	assert.match(cut!.error!, /the server stopped/)
	await press.ask(`DELETE`, `/api/pressings/${id}`)
	free()
	assert.deepEqual(
		(await press.ask<PressState>(`GET`, `/api/state`)).pressings,
		[],
	)
})

test(`a burn waits for a blank disc, and is read back`, async (t) => {
	const press = await open(t, {}, `absent`)
	const image = await pressed(press, await order(press))
	const drive = await press.until(({ drives }) => drives[0])
	assert.equal(drive.media.state, `absent`)
	const { id } = await press.ask<Burn>(`POST`, `/api/burns`, {
		pressing: image.id,
		drive: drive.id,
	})
	const find = (state: Burn[`state`]) =>
		press.until(({ burns }) =>
			burns.find((each) => each.id === id && each.state === state),
		)
	assert.match((await find(`needs a disc`)).error!, /put in/)
	assert.equal(
		(await press.send(`DELETE`, `/api/pressings/${image.id}`)).status,
		409,
	)
	let burnt = (): void => {}
	press.hold.until = new Promise((done) => (burnt = done))
	press.media.state = `blank`
	const { progress } = await find(`burning`)
	assert.ok(progress <= 0.25)
	// This is what keeps the server from stopping half way through a disc.
	assert.equal(press.writing(), true)
	assert.equal((await press.send(`DELETE`, `/api/burns/${id}`)).status, 400)
	burnt()
	await find(`done`)
	assert.equal(press.writing(), false)
	assert.equal(await readFile(press.drive, `utf8`), `image of A_DAY_A_NIGHT`)
})

test(`a burn that is waiting can be called off`, async (t) => {
	const press = await open(t, {}, `written`)
	const image = await pressed(press, await order(press))
	const drive = await press.until(({ drives }) => drives[0])
	const { id } = await press.ask<Burn>(`POST`, `/api/burns`, {
		pressing: image.id,
		drive: drive.id,
	})
	await press.until(({ burns: [burn] }) =>
		burn?.state === `needs a disc` ? burn : undefined,
	)
	await press.ask(`DELETE`, `/api/burns/${id}`)
	assert.deepEqual((await press.ask<PressState>(`GET`, `/api/state`)).burns, [])
	assert.ok(!press.ran.some(([, first]) => first === `-as`))
})

const bring = (
	press: Press,
	name: string,
	body: Buffer,
	listing?: number,
): Promise<Response> =>
	press.send(
		`POST`,
		listing === undefined ? `/api/images` : `/api/folders`,
		body,
		{
			"x-name": encodeURIComponent(name),
			...(listing === undefined ? {} : { "x-listing": `${listing}` }),
		},
	)
const errorOf = async (answer: Response): Promise<string> =>
	((await answer.json()) as { error: string }).error

test(`an image that was made somewhere else is burned as it is`, async (t) => {
	const press = await open(t)
	// One that does not end with a whole block is filled up to it.
	const cut = sampleImage().subarray(0, -5)
	const { id, name, state } = (await (
		await bring(press, `Old Game.iso`, cut)
	).json()) as Pressing
	assert.deepEqual([name, state], [`Old Game`, `ready`])
	const drive = await press.until(({ drives }) => drives[0])
	await press.ask(`POST`, `/api/burns`, { pressing: id, drive: drive.id })
	const burn = await press.until(({ burns: [now] }) =>
		now?.state === `done` || now?.state === `failed` ? now : undefined,
	)
	assert.equal(burn.state, `done`, burn.error)
	assert.deepEqual(await readFile(press.drive), sampleImage())
	await press.again()
	const [kept] = (await press.ask<PressState>(`GET`, `/api/state`)).pressings
	assert.deepEqual([kept?.id, kept?.state], [id, `ready`])
})

test(`a file that would spoil a disc is not taken for an image`, async (t) => {
	const press = await open(t)
	const other = await bring(press, `song.iso`, Buffer.alloc(90_000, 7))
	assert.match(await errorOf(other), /not an image/)
	const short = await bring(press, `half.iso`, sampleImage(9000))
	assert.match(await errorOf(short), /cut short/)
	const state = await press.ask<PressState>(`GET`, `/api/state`)
	assert.deepEqual(state.pressings, [])
	const left = await readdir(path.join(press.folder, `data`, `work`))
	assert.deepEqual(left, [])
})

test(`a folder is made into an image with its files on it`, async (t) => {
	const press = await open(t)
	const { body, listing } = wrapFolder({
		"Setup.exe": `run`,
		"Data/Deep/D\u00e9j\u00e0.txt": `d\u00e9j\u00e0 vu`,
		"empty.dat": ``,
	})
	const { id } = (await (
		await bring(press, `My Game`, body, listing)
	).json()) as Pressing
	const made = await press.until(({ pressings: [now] }) =>
		now?.state === `pressing` ? undefined : now,
	)
	assert.deepEqual([made.id, made.state], [id, `ready`], made.error)
	const image = await press.send(`GET`, `/api/pressings/${id}/image`)
	assert.equal(
		await image.text(),
		`image of MY_GAME\nData/Deep/D\u00e9j\u00e0.txt: d\u00e9j\u00e0 vu\nSetup.exe: run\nempty.dat: `,
	)
	assert.deepEqual(
		await readdir(path.join(press.folder, `data`, `work`)),
		[],
		`the copy is cleared away`,
	)
})

test(`a folder is refused whole, and one can be stopped`, async (t) => {
	const press = await open(t)
	const out = wrapFolder({ "../../out.txt": `out` })
	const outside = await bring(press, `sly`, out.body, out.listing)
	assert.equal(outside.status, 400)
	const { body, listing } = wrapFolder({ "a.txt": `one`, "b.txt": `two` })
	const less = await bring(press, `less`, body.subarray(0, -2), listing)
	assert.match(await errorOf(less), /not what it says/)
	assert.deepEqual(
		await readdir(path.join(press.folder, `data`)).then((all) =>
			all.filter((name) => name.endsWith(`.txt`)),
		),
		[],
	)
	let free = (): void => {}
	press.hold.until = new Promise((done) => (free = done))
	await bring(press, `stopped`, body, listing)
	const { id, progress } = await press.until(({ pressings: [now] }) =>
		now !== undefined && now.progress > 0 ? now : undefined,
	)
	assert.equal(progress, 0.5)
	await press.ask(`DELETE`, `/api/pressings/${id}`)
	free()
	const state = await press.ask<PressState>(`GET`, `/api/state`)
	assert.deepEqual(state.pressings, [])
})

test(`footage that a disc is made of is not thrown away`, async (t) => {
	const press = await open(t)
	const { disc } = await order(press)
	await press.ask(`PUT`, `/api/discs/disc1`, { disc, edition: 0 })
	const route = `/api/footage/${disc.tracks[0]!.footage}`
	assert.equal((await press.send(`DELETE`, route)).status, 409)
	await press.ask(`DELETE`, `/api/discs/disc1`)
	await press.ask(`DELETE`, route)
	const frame = await press.send(`GET`, `${route}/frame?at=1&high=240`)
	assert.equal(frame.status, 404)
})

test(`with a password, nothing is told to who does not have it`, async (t) => {
	const press = await open(t, { password: `open sesame` })
	const with_ = (words: string): Record<string, string> => ({
		authorization: `Basic ${Buffer.from(words).toString(`base64`)}`,
	})
	const look = async (headers?: Record<string, string>): Promise<number> =>
		(await press.send(`GET`, `/api/state`, undefined, headers)).status
	assert.equal(await look(), 401)
	assert.equal(await look(with_(`press:open sesames`)), 401)
	assert.equal(await look(with_(`press:open sesame`)), 200)
	// What watches over it has no password, and is told only if it is well.
	assert.equal((await press.send(`GET`, `/health`)).status, 200)
})

test(`another site's page can do nothing here`, async (t) => {
	const press = await open(t)
	const away = await press.send(`DELETE`, `/api/discs/disc1`, undefined, {
		origin: `https://example.com`,
	})
	assert.equal(away.status, 403)
	// A name of its own that it has pointed at this machine is no better.
	const status = await new Promise<number | undefined>((done, fail) => {
		request(
			`${press.url()}/api/state`,
			{ headers: { host: `example.com` } },
			(answer) => {
				answer.resume()
				done(answer.statusCode)
			},
		)
			.on(`error`, fail)
			.end()
	})
	assert.equal(status, 403)
})

test(`a burner somewhere else is given the image once, and the job`, async (t) => {
	const given: string[] = []
	const images: { id: string; digest: string }[] = []
	const jobs: object[] = []
	const burner = createServer((asked, answer) => {
		const chunks: Buffer[] = []
		asked.on(`data`, (chunk: Buffer) => chunks.push(chunk))
		asked.on(`end`, () => {
			const body = Buffer.concat(chunks).toString()
			let said: object = {}
			if (asked.url === `/api/images`) {
				given.push(`${asked.headers[`x-burner-filename`]}: ${body}`)
				said = { id: `i1` }
			} else if (asked.url === `/api/jobs`) {
				jobs.push(JSON.parse(body) as object)
				said = { id: `j1` }
			} else
				said = {
					images,
					jobs: [],
					workers: [
						{
							id: `w1`,
							name: `iron`,
							online: true,
							drives: [
								{
									id: `sr0`,
									name: `sr0`,
									model: ``,
									media: { state: `blank` },
								},
							],
						},
					],
				}
			answer.end(JSON.stringify(said))
		})
	})
	await new Promise<void>((ready) => burner.listen(0, `127.0.0.1`, ready))
	t.after(() => {
		burner.close()
		burner.closeAllConnections()
	})
	const press = await open(t, {
		burner: ({ changed, pressingOf }) =>
			burnerAway({
				url: `http://127.0.0.1:${(burner.address() as AddressInfo).port}`,
				password: `secret`,
				pressingOf,
				changed,
			}),
	})
	const image = await pressed(press, await order(press))
	const drive = await press.until(({ drives }) => drives[0])
	await press.ask(`POST`, `/api/burns`, { pressing: image.id, drive: drive.id })
	for (let tries = 0; jobs.length === 0 && tries < 100; tries++)
		await new Promise((next) => setTimeout(next, 20))
	assert.deepEqual(given, [`A Day a Night.iso: image of A_DAY_A_NIGHT`])
	assert.deepEqual(jobs, [{ imageId: `i1`, workerId: `w1`, driveId: `sr0` }])
})
