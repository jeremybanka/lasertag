/**
 * Making a disc's image. The tracks are most of the work, and a track that has
 * not changed is not encoded again: so the second pressing of a disc, with a
 * button moved, takes seconds.
 */
import { createReadStream } from "node:fs"
import { createHash } from "node:crypto"
import { access, mkdir, rename, rm, stat, writeFile } from "node:fs/promises"
import path from "node:path"
import type { Readable } from "node:stream"

import {
	DISC_ROOM,
	faultsOf,
	pictureRate,
	trackSeconds,
} from "../model/checks.ts"
import type { Disc, Menu, Track } from "../model/disc.ts"
import { counted, newId, trackNamed } from "../model/disc.ts"
import type { Listed } from "../model/folder.ts"
import type { PlateLayer, Pressing, PressOrder } from "../model/protocol.ts"
import {
	cuesOf,
	cuesSpu,
	skippedOf,
	discXml,
	highlightPng,
	menuSpu,
	volumeName,
} from "./dvd.ts"
import { screensOf } from "../model/frame.ts"
import type { FootageShelf } from "./footage.ts"
import { reasonOf } from "./footage.ts"
import { folderArgs, imageDone, receiveFolder, receiveImage } from "./images.ts"
import type { Store } from "./store.ts"
import { digest, isId } from "./store.ts"
import type { Run } from "./tools.ts"
import { turnstile } from "./tools.ts"
import type { MenuInput } from "./video.ts"
import { clipArgs, menuArgs, secondsDone, trackArgs } from "./video.ts"

/** A change to how discs are made is a change to every disc's id. */
const EDITION = `1`

/** A menu with nothing moving on it is this long, and then it waits. */
const STILL = 1

/** A pressing as it is kept. `digest` is its image's, for a burner to know it. */
export type KeptPressing = Pressing & { digest?: string }

async function digestFile(file: string): Promise<string> {
	const hash = createHash(`sha256`)
	for await (const chunk of createReadStream(file)) hash.update(chunk as Buffer)
	return hash.digest(`hex`)
}

type PressRoom = Awaited<ReturnType<typeof openPress>>

export async function openPress(
	store: Store,
	shelf: FootageShelf,
	run: Run,
	changed: () => void,
) {
	const pressings = new Map<string, KeptPressing>()
	const stops = new Map<string, AbortController>()
	const alone = turnstile(1)

	const image = (id: string): string => store.at(`pressings`, id, `disc.iso`)
	const plate = (id: string): string => store.at(`plates`, `${id}.png`)
	const keep = async (pressing: KeptPressing): Promise<void> => {
		pressings.set(pressing.id, pressing)
		changed()
		await store.writeJson(pressing, `pressings`, pressing.id, `about.json`)
	}

	for (const id of await store.list(`pressings`)) {
		const pressing = await store.readJson<KeptPressing>(
			`pressings`,
			id,
			`about.json`,
		)
		if (pressing === undefined) await store.remove(`pressings`, id)
		else if (pressing.state === `pressing`)
			await keep({
				...pressing,
				state: `failed`,
				error: `the server stopped while it was being pressed`,
			})
		else pressings.set(id, pressing)
	}

	/** A track by itself, encoded, or as it was encoded before. */
	const encodeTrack = async (
		disc: Disc,
		track: Track,
		rate: number,
		signal: AbortSignal,
		onDone: (share: number) => void,
	): Promise<string> => {
		const footage = shelf.get(track.footage)
		if (footage === undefined)
			throw new Error(`${track.name} has lost its footage`)
		const seconds = track.to - track.from
		const marks = track.chapters.map(({ at }) => at)
		const id = digest(
			EDITION,
			JSON.stringify([
				track.footage,
				track.from,
				track.to,
				marks,
				disc.shape,
				rate,
			]),
		)
		const file = store.at(`tracks`, `${id}.mpg`)
		if (await there(file)) return file
		const beside = store.at(`tracks`, `${id}.making`)
		try {
			await run(
				`ffmpeg`,
				trackArgs(disc, track, footage, shelf.source(footage.id), rate, beside),
				{
					signal,
					onLine: (line) => {
						const done = secondsDone(line)
						if (done !== undefined) onDone(Math.min(1, done / seconds))
					},
				},
			)
			await rename(beside, file)
		} finally {
			await rm(beside, { force: true })
		}
		return file
	}

	const drawMenu = async (
		disc: Disc,
		menu: Menu,
		layers: readonly PlateLayer[],
		work: string,
		signal: AbortSignal,
	): Promise<{ file: string; loops: boolean }> => {
		const name = path.join(work, `menu-${disc.menus.indexOf(menu) + 1}`)
		let seconds = 0
		const inputs: MenuInput[] = []
		for (const [index, layer] of layers.entries()) {
			if (`plate` in layer) {
				inputs.push({ plate: plate(layer.plate) })
				continue
			}
			const { box, clip } = layer
			const footage = shelf.get(trackNamed(disc, clip.track)?.footage ?? ``)
			if (footage === undefined)
				throw new Error(`${menu.name} has a clip whose footage is gone`)
			const file = `${name}-clip-${index}.mkv`
			// The box is in the disc's pixels, and those are not square.
			const pixel = disc.shape === `wide` ? 32 / 27 : 8 / 9
			await run(
				`ffmpeg`,
				clipArgs(
					shelf.source(footage.id),
					clip,
					footage.aspect,
					(box.width * pixel) / box.height,
					box,
					file,
				),
				{ signal },
			)
			seconds = Math.max(seconds, clip.to - clip.at)
			inputs.push({ clip: file, at: box })
		}
		let file = `${name}.mpg`
		await run(`ffmpeg`, menuArgs(disc, inputs, seconds || STILL, file), {
			signal,
		})
		for (const [stream, screen] of screensOf(disc).entries()) {
			const picture = `${name}-${screen}.png`
			const words = `${name}-${screen}.xml`
			await writeFile(picture, highlightPng(disc, menu, screen))
			await writeFile(words, menuSpu(disc, menu, screen, picture))
			const into = `${name}-${screen}.mpg`
			await run(`spumux`, [`-s`, `${stream}`, words], {
				from: file,
				into,
				signal,
			})
			file = into
		}
		return { file, loops: seconds > 0 }
	}

	const make = async (
		id: string,
		{ cues, disc, menus }: PressOrder,
		signal: AbortSignal,
	): Promise<{ bytes: number; digest: string }> => {
		const work = store.at(`work`, id)
		await mkdir(work, { recursive: true })
		const now = (): KeptPressing => pressings.get(id)!
		const say = (step: string, progress: number): void => {
			signal.throwIfAborted()
			pressings.set(id, { ...now(), step, progress })
			changed()
		}
		try {
			const total = trackSeconds(disc)
			const rate = pictureRate(total)
			// Twice over, since the image is made from a copy of all of it.
			const needs = ((total * (rate + 400_000)) / 8) * 2.2 + 50_000_000
			const { free } = await store.room()
			if (free < needs)
				throw new Error(
					`it needs ${Math.ceil(needs / 1e9)} GB of room, and there is ${(free / 1e9).toFixed(1)}`,
				)
			let before = 0
			const tracks: string[] = []
			for (const [index, track] of disc.tracks.entries()) {
				const share = (track.to - track.from) / total
				const step = `encoding ${track.name}`
				say(step, before * 0.85)
				let file = await encodeTrack(disc, track, rate, signal, (done) => {
					say(step, (before + share * done) * 0.85)
				})
				const spoken = cuesOf(track)
				if (spoken.length > 0) {
					const words = path.join(work, `track-${index + 1}.xml`)
					const into = path.join(work, `track-${index + 1}.mpg`)
					await writeFile(
						words,
						cuesSpu(spoken, (cue) => plate(cues[cue.id] ?? ``)),
					)
					const said = await run(`spumux`, [`-s`, `0`, words], {
						from: file,
						into,
						signal,
					})
					const lost = skippedOf(said)
					if (lost > 0)
						throw new Error(
							`a disc has no room for ${counted(lost, `subtitle`)} of ${track.name}: try a smaller blur`,
						)
					file = into
				}
				tracks.push(file)
				before += share
			}
			const drawn = []
			for (const menu of disc.menus) {
				say(
					`drawing ${menu.name}`,
					0.85 + (0.05 * drawn.length) / disc.menus.length,
				)
				drawn.push(
					await drawMenu(disc, menu, menus[menu.id] ?? [], work, signal),
				)
			}
			say(`putting it together`, 0.9)
			const words = path.join(work, `disc.xml`)
			const files = path.join(work, `disc`)
			await writeFile(words, discXml(disc, { menus: drawn, tracks }))
			await run(`dvdauthor`, [`-o`, files, `-x`, words], { signal })
			say(`making the image`, 0.95)
			const beside = path.join(work, `disc.iso`)
			await run(
				`genisoimage`,
				[
					`-quiet`,
					`-dvd-video`,
					`-V`,
					volumeName(disc.name),
					`-o`,
					beside,
					files,
				],
				{ signal },
			)
			const { size } = await stat(beside)
			if (size > DISC_ROOM)
				throw new Error(
					`it came to ${(size / 1e9).toFixed(1)} GB, over a disc's 4.7`,
				)
			const known = await digestFile(beside)
			await rename(beside, image(id))
			return { bytes: size, digest: known }
		} finally {
			await rm(work, { recursive: true, force: true })
		}
	}

	/** Make one in its turn, and keep what becomes of it. */
	const begin = async (
		about: Pick<Pressing, `disc` | `id` | `name`>,
		work: (signal: AbortSignal) => Promise<{ bytes: number; digest: string }>,
	): Promise<Pressing> => {
		const { id, name } = about
		const pressing: KeptPressing = {
			...about,
			state: `pressing`,
			step: `waiting its turn`,
			progress: 0,
			bytes: 0,
			made: Date.now(),
		}
		const stop = new AbortController()
		stops.set(id, stop)
		await mkdir(store.at(`pressings`, id), { recursive: true })
		await keep(pressing)
		void alone(() => work(stop.signal))
			.then(
				(made) =>
					keep({
						...pressing,
						...made,
						state: `ready`,
						step: ``,
						progress: 1,
					}),
				async (error: unknown) => {
					if (stop.signal.aborted) return
					const { progress, step } = pressings.get(id) ?? pressing
					await keep({
						...pressing,
						...{ progress, step, state: `failed`, error: reasonOf(error) },
					})
				},
			)
			// Such as when there is no room left to write it down.
			.catch((error: unknown) => {
				console.error(`${name}: ${reasonOf(error)}`)
			})
			.finally(() => stops.delete(id))
		return pressing
	}

	return {
		all: (): Pressing[] =>
			[...pressings.values()]
				.sort((a, b) => b.made - a.made)
				.map(({ digest: _, ...pressing }) => pressing),
		get: (id: string): KeptPressing | undefined => pressings.get(id),
		image,

		/** Keep a picture that the page drew. The same picture has the same id. */
		addPlate: async (picture: Buffer): Promise<string> => {
			if (picture.readUInt32BE(0) !== 0x89504e47)
				throw new Error(`a plate is a PNG`)
			const id = digest(picture)
			if (!(await there(plate(id)))) await writeFile(plate(id), picture)
			return id
		},

		/** Press a disc. One that is pressed already is given back as it is. */
		press: async (order: PressOrder): Promise<Pressing> => {
			const { disc } = order
			const fault = faultsOf(disc, shelf.all()).find(
				({ kind }) => kind === `danger`,
			)
			if (fault !== undefined) throw new Error(fault.say)
			const plates = [
				...Object.values(order.cues),
				...Object.values(order.menus).flatMap((layers) =>
					layers.flatMap((layer) => (`plate` in layer ? [layer.plate] : [])),
				),
			]
			for (const id of plates)
				if (!isId(id) || !(await there(plate(id))))
					throw new Error(`a plate of it has not arrived`)
			const id = digest(EDITION, JSON.stringify(order)).slice(0, 12)
			const before = pressings.get(id)
			if (before !== undefined && before.state !== `failed`) return before
			return begin({ id, disc: disc.id, name: disc.name }, (signal) =>
				make(id, order, signal),
			)
		},

		/** Take an image that was made somewhere else. */
		takeImage: async (name: string, from: Readable): Promise<Pressing> => {
			const id = newId()
			const beside = store.at(`work`, `${id}.iso`)
			try {
				const made = await receiveImage(from, beside)
				await mkdir(store.at(`pressings`, id), { recursive: true })
				await rename(beside, image(id))
				const pressing: KeptPressing = {
					id,
					name: titleOf(name.replace(/\.(iso|img)$/i, ``)),
					...made,
					state: `ready`,
					step: ``,
					progress: 1,
					made: Date.now(),
				}
				await keep(pressing)
				return pressing
			} finally {
				await rm(beside, { force: true })
			}
		},

		/** Take a folder, and make an image with what is in it. */
		takeFolder: async (
			called: string,
			from: Readable,
			long: number,
			readListing: (said: string) => Listed[],
		): Promise<Pressing> => {
			const id = newId()
			const name = titleOf(called)
			const work = store.at(`work`, id)
			const clear = (): Promise<void> =>
				rm(work, { recursive: true, force: true })
			const files = path.join(work, `files`)
			await mkdir(files, { recursive: true })
			try {
				await receiveFolder(from, long, readListing, files)
			} catch (error) {
				await clear()
				throw error
			}
			return begin({ id, name }, async (signal) => {
				const say = (progress: number): void => {
					const now = pressings.get(id)
					if (now === undefined || signal.aborted) return
					pressings.set(id, { ...now, step: `making the image`, progress })
					changed()
				}
				try {
					say(0)
					const beside = path.join(work, `disc.iso`)
					await run(`genisoimage`, folderArgs(name, files, beside), {
						signal,
						onLine: (line) => {
							const done = imageDone(line)
							if (done !== undefined) say(done)
						},
					})
					const { size } = await stat(beside)
					const known = await digestFile(beside)
					await rename(beside, image(id))
					return { bytes: size, digest: known }
				} finally {
					await clear()
				}
			})
		},

		/** Stop making one, or throw one away. */
		remove: async (id: string): Promise<void> => {
			stops.get(id)?.abort()
			pressings.delete(id)
			await store.remove(`pressings`, id)
			changed()
		},
		/** Stop all of it. What was being made says so when this opens again. */
		close: (): void => {
			for (const stop of stops.values()) stop.abort()
		},
	}
}

/** What a file or a folder was called, as an image is. */
function titleOf(name: string): string {
	return path.basename(name).slice(0, 200) || `disc`
}

function there(file: string): Promise<boolean> {
	return access(file).then(
		() => true,
		() => false,
	)
}
