/** The video the server was given: read, looked at, and cut into frames. */
import { createWriteStream } from "node:fs"
import { access, mkdir, rename } from "node:fs/promises"
import path from "node:path"
import type { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"

import { newId } from "../model/disc.ts"
import type { Footage } from "../model/protocol.ts"
import type { Store } from "./store.ts"
import type { Run } from "./tools.ts"
import { turnstile } from "./tools.ts"
import { frameArgs, previewArgs, readProbe, secondsDone } from "./video.ts"

/** The heights a frame can be asked for in: a thumbnail, and a menu's own. */
export const FRAME_HEIGHTS = [96, 240, 720] as const

/** What went wrong, for a person to read. */
export function reasonOf(error: unknown): string {
	return error instanceof Error ? error.message : String(error)
}

export type FootageShelf = Awaited<ReturnType<typeof openFootage>>

export async function openFootage(store: Store, run: Run, changed: () => void) {
	const shelf = new Map<string, Footage>()
	const looking = turnstile(4)
	const copying = turnstile(1)
	const asked = new Map<string, Promise<string>>()
	const stops = new Map<string, AbortController>()

	const source = (id: string): string => store.at(`footage`, id, `source`)
	const keep = async (footage: Footage): Promise<void> => {
		if (!stops.has(footage.id)) return
		shelf.set(footage.id, footage)
		changed()
		await store.writeJson(footage, `footage`, footage.id, `about.json`)
	}

	/** Make the small copy that a browser can play. */
	const makePreview = (footage: Footage): Promise<void> =>
		copying(async () => {
			const { id, seconds } = footage
			const signal = stops.get(id)?.signal
			if (signal === undefined) return
			const beside = store.at(`footage`, id, `making.mp4`)
			await run(`ffmpeg`, previewArgs(source(id), footage, beside), {
				signal,
				onLine: (line) => {
					const done = secondsDone(line)
					const now = shelf.get(id)
					if (done === undefined || now === undefined) return
					const preview = Math.min(0.99, done / seconds)
					shelf.set(id, { ...now, preview })
					changed()
				},
			})
			await rename(beside, store.at(`footage`, id, `preview.mp4`))
			await keep({ ...(shelf.get(id) ?? footage), preview: 1 })
		}).catch((error: unknown) => {
			// It can go on a disc all the same: only the player here has no use for it.
			if (stops.get(footage.id)?.signal.aborted === false)
				console.error(`no preview of ${footage.name}: ${reasonOf(error)}`)
		})

	const read = async (footage: Footage): Promise<void> => {
		const { id } = footage
		try {
			const said = await run(`ffprobe`, [
				...[`-v`, `error`, `-print_format`, `json`],
				...[`-show_format`, `-show_streams`, source(id)],
			])
			const known: Footage = { ...footage, ...readProbe(said), state: `ready` }
			await keep(known)
			void makePreview(known)
		} catch (error) {
			await keep({
				...footage,
				state: `failed`,
				error: reasonOf(error),
			}).catch((unkept: unknown) => console.error(reasonOf(unkept)))
		}
	}

	for (const id of await store.list(`footage`)) {
		const footage = await store.readJson<Footage>(`footage`, id, `about.json`)
		// Without this it was still arriving when the server stopped.
		if (footage === undefined) {
			await store.remove(`footage`, id)
			continue
		}
		stops.set(id, new AbortController())
		shelf.set(id, footage)
		if (footage.state === `reading`) void read(footage)
		else if (footage.state === `ready` && footage.preview < 1)
			void makePreview(footage)
	}

	return {
		all: (): Footage[] =>
			[...shelf.values()].sort((a, b) => a.name.localeCompare(b.name)),
		get: (id: string): Footage | undefined => shelf.get(id),
		source,
		preview: (id: string): string => store.at(`footage`, id, `preview.mp4`),

		/** Take a file as it arrives. It is on the shelf once it is all here. */
		add: async (name: string, from: Readable): Promise<Footage> => {
			const id = newId()
			await mkdir(store.at(`footage`, id, `frames`), { recursive: true })
			let bytes = 0
			try {
				await pipeline(
					from,
					async function* (chunks: AsyncIterable<Buffer>) {
						for await (const chunk of chunks) {
							bytes += chunk.length
							yield chunk
						}
					},
					createWriteStream(source(id)),
				)
				if (bytes === 0) throw new Error(`the file is empty`)
			} catch (error) {
				await store.remove(`footage`, id)
				throw error
			}
			stops.set(id, new AbortController())
			const footage: Footage = {
				id,
				name: path.basename(name).slice(0, 200) || `footage`,
				bytes,
				seconds: 0,
				aspect: 16 / 9,
				height: 0,
				sound: false,
				state: `reading`,
				preview: 0,
			}
			await keep(footage)
			void read(footage)
			return footage
		},

		remove: async (id: string): Promise<void> => {
			stops.get(id)?.abort()
			stops.delete(id)
			shelf.delete(id)
			await store.remove(`footage`, id)
			changed()
		},

		/** Stop reading and copying. It goes on with them when it opens again. */
		close: (): void => {
			for (const stop of stops.values()) stop.abort()
		},

		/** The file of one frame, which is cut the first time it is asked for. */
		frame: async (id: string, at: number, height: number): Promise<string> => {
			const footage = shelf.get(id)
			if (footage?.state !== `ready`)
				throw new Error(`there is no such footage`)
			// The very last frame may be a little before the end.
			const time = Math.min(Math.max(0, at), Math.max(0, footage.seconds - 0.1))
			const name = `${time.toFixed(2)}-${height}.jpg`
			const file = store.at(`footage`, id, `frames`, name)
			const there = asked.get(file)
			if (there !== undefined) return there
			const cutting = access(file)
				.catch(() =>
					looking(async () => {
						const beside = `${file}.making.jpg`
						await run(
							`ffmpeg`,
							frameArgs(
								source(id),
								footage,
								Number(time.toFixed(2)),
								height,
								beside,
							),
						)
						await rename(beside, file)
					}),
				)
				.then(() => file)
				.finally(() => asked.delete(file))
			asked.set(file, cutting)
			return cutting
		},
	}
}
