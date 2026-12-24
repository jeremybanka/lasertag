/**
 * The drives in this machine, by way of xorriso.
 *
 * Nothing is ever written to a disc that is not blank. Once writing has begun
 * it is not tried again by itself, whatever goes wrong: nobody but a person
 * can say what state the disc is in.
 */
import { createHash } from "node:crypto"
import { createReadStream } from "node:fs"
import { readdir, readFile } from "node:fs/promises"
import { hostname } from "node:os"
import path from "node:path"

import { newId } from "../model/disc.ts"
import { whyNot } from "../model/media.ts"
import type { Burn, Drive } from "../model/protocol.ts"
import { BURNING } from "../model/protocol.ts"
import type { Burner, Image } from "./burner.ts"
import { readMedia, readWritten } from "./burner.ts"
import { reasonOf } from "./footage.ts"
import type { Store } from "./store.ts"
import type { Run } from "./tools.ts"

/** How often a drive that is doing nothing is looked at, in milliseconds. */
const LOOK = 6000

/** The optical drives that Linux has found: `/dev/sr0`. */
async function foundDevices(): Promise<string[]> {
	const blocks = await readdir(`/sys/class/block`).catch(() => [])
	return blocks
		.filter((name) => /^sr\d+$/.test(name))
		.sort()
		.map((name) => `/dev/${name}`)
}

async function modelOf(device: string): Promise<string> {
	const about = `/sys/class/block/${path.basename(device)}/device`
	const read = (name: string): Promise<string> =>
		readFile(path.join(about, name), `utf8`).then(
			(text) => text.trim(),
			() => ``,
		)
	const words = [await read(`vendor`), await read(`model`)].filter(Boolean)
	if (words.length > 0) return words.join(` `)
	return device.startsWith(`stdio:`)
		? `a file, to practice on`
		: `optical drive`
}

export async function burnerHere(config: {
	store: Store
	run: Run
	changed: () => void
	/** Which drives, if not every one there is. xorriso's own names will do. */
	devices?: readonly string[] | undefined
}): Promise<Burner> {
	const { changed, run, store } = config
	const host = hostname()
	const drives = new Map<string, Drive & { device: string }>()
	const burns = new Map<string, Burn>()
	const stops = new Map<string, AbortController>()
	/** The drives that are writing or reading, which are not to be asked. */
	const busy = new Set<string>()
	let closed = false
	let timer: ReturnType<typeof setTimeout> | undefined

	const keep = async (): Promise<void> => {
		changed()
		await store.writeJson([...burns.values()].slice(-100), `burns.json`)
	}
	for (const burn of (await store.readJson<Burn[]>(`burns.json`)) ?? []) {
		const cut = BURNING.includes(burn.state)
		const wrote = burn.state === `burning` || burn.state === `checking`
		burns.set(burn.id, {
			...burn,
			...(cut
				? {
						state: `failed` as const,
						error: wrote
							? `the server stopped while it was writing: look at the disc`
							: `the server stopped before it was burned`,
					}
				: {}),
		})
	}

	const look = async (device: string): Promise<Drive> => {
		const id = path
			.basename(device)
			.replace(/[^a-z0-9]/gi, ``)
			.toLowerCase()
		const said = await run(`xorriso`, [
			`-outdev`,
			device,
			`-toc`,
			`-pvd_info`,
		]).catch(reasonOf)
		const drive = {
			id,
			device,
			name: device.replace(/^\/dev\/|^stdio:.*\//, ``),
			model: await modelOf(device),
			host,
			online: true,
			media: readMedia(said),
		}
		if (!busy.has(id) && !closed) drives.set(id, drive)
		return drive
	}
	const round = async (): Promise<void> => {
		const devices = config.devices ?? (await foundDevices())
		const before = JSON.stringify([...drives.values()])
		for (const [id, { device }] of drives)
			if (!devices.includes(device) && !busy.has(id)) drives.delete(id)
		for (const device of devices) {
			const known = [...drives.values()].find(
				(drive) => drive.device === device,
			)
			if (known === undefined || !busy.has(known.id)) await look(device)
		}
		if (before !== JSON.stringify([...drives.values()])) changed()
		if (!closed) timer = setTimeout(() => void round(), LOOK)
	}
	void round()

	const set = async (id: string, change: Partial<Burn>): Promise<void> => {
		const burn = burns.get(id)
		if (burn === undefined) return
		burns.set(id, { ...burn, ...change, changed: Date.now() })
		await keep()
	}

	const work = async (
		burn: Burn,
		image: Image,
		device: string,
	): Promise<void> => {
		const stop = new AbortController()
		stops.set(burn.id, stop)
		const { signal } = stop
		try {
			// Wait for the drive, and then for a disc that will do.
			for (;;) {
				signal.throwIfAborted()
				if (!busy.has(burn.drive)) {
					busy.add(burn.drive)
					const { media } = await look(device)
					const why = whyNot(media, image.bytes)
					if (why === undefined) break
					busy.delete(burn.drive)
					const now = burns.get(burn.id)
					if (now?.state !== `needs a disc` || now.error !== why)
						await set(burn.id, { state: `needs a disc`, error: why })
				}
				await new Promise((next) => setTimeout(next, LOOK / 2))
			}
			signal.throwIfAborted()
			stops.delete(burn.id)
			await set(burn.id, { state: `burning`, progress: 0, error: undefined })
			await run(
				`xorriso`,
				[`-as`, `cdrecord`, `-v`, `dev=${device}`, image.file],
				{
					onLine: (line) => {
						const progress = readWritten(line)
						const now = burns.get(burn.id)
						if (progress === undefined || now === undefined) return
						burns.set(burn.id, { ...now, progress, changed: Date.now() })
						changed()
					},
				},
			)
			await set(burn.id, { state: `checking`, progress: 0 })
			await check(device, image, (progress) => {
				const now = burns.get(burn.id)
				if (now === undefined) return
				burns.set(burn.id, { ...now, progress, changed: Date.now() })
				changed()
			})
			await set(burn.id, { state: `done`, progress: 1 })
			if (!device.startsWith(`stdio:`))
				await run(`xorriso`, [`-outdev`, device, `-eject`, `all`]).catch(
					() => ``,
				)
		} catch (error) {
			if (!signal.aborted)
				await set(burn.id, { state: `failed`, error: reasonOf(error) }).catch(
					(unkept: unknown) => console.error(reasonOf(unkept)),
				)
		} finally {
			stops.delete(burn.id)
			busy.delete(burn.drive)
			if (!closed) await look(device).then(changed)
		}
	}

	return {
		drives: () => [...drives.values()].map(({ device: _, ...drive }) => drive),
		burns: () => [...burns.values()].sort((a, b) => b.made - a.made),
		error: () => undefined,
		burn: async (image, driveId) => {
			const drive = drives.get(driveId)
			if (drive === undefined) throw new Error(`there is no such drive`)
			const now = Date.now()
			const burn: Burn = {
				id: newId(),
				pressing: image.pressing,
				name: image.name,
				drive: driveId,
				state: `waiting`,
				progress: 0,
				made: now,
				changed: now,
			}
			burns.set(burn.id, burn)
			await keep()
			void work(burn, image, drive.device)
			return burn
		},
		cancel: async (id) => {
			const burn = burns.get(id)
			if (burn === undefined) return
			if (burn.state === `burning` || burn.state === `checking`)
				throw new Error(
					`it is being written, and stopping would spoil the disc`,
				)
			stops.get(id)?.abort()
			burns.delete(id)
			await keep()
		},
		writing: () => [...burns.values()].some(({ state }) => state === `burning`),
		close: () => {
			closed = true
			clearTimeout(timer)
			for (const stop of stops.values()) stop.abort()
		},
	}
}

/** Read the disc back, and see that it is what was sent to it. */
async function check(
	device: string,
	image: Image,
	onDone: (share: number) => void,
): Promise<void> {
	const hash = createHash(`sha256`)
	const file = device.replace(/^stdio:/, ``)
	let read = 0
	let told = 0
	for await (const chunk of createReadStream(file, { end: image.bytes - 1 })) {
		hash.update(chunk as Buffer)
		read += (chunk as Buffer).length
		if (read - told < 32_000_000) continue
		told = read
		onDone(read / image.bytes)
	}
	if (hash.digest(`hex`) !== image.digest)
		throw new Error(`what was read back is not what was written`)
}
