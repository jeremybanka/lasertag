/**
 * Where the server keeps things: plain files in one folder, which can be
 * copied, backed up, and read by a person.
 *
 * ```
 * discs/<id>.json            what someone is making
 * footage/<id>/              source, about.json, preview.mp4, frames/
 * plates/<id>.png            a menu or a subtitle, as the page drew it
 * tracks/<id>.mpg            a track that is encoded already
 * pressings/<id>/            about.json, disc.iso
 * burns.json
 * ```
 */
import { createHash } from "node:crypto"
import {
	mkdir,
	readdir,
	readFile,
	rename,
	rm,
	statfs,
	writeFile,
} from "node:fs/promises"
import path from "node:path"

const FOLDERS = [`discs`, `footage`, `plates`, `pressings`, `tracks`, `work`]

/** An id that this server or the page has made: never a path. */
export function isId(id: unknown): id is string {
	return typeof id === `string` && /^[a-z0-9]{4,64}$/.test(id)
}

export type Store = Awaited<ReturnType<typeof openStore>>

export async function openStore(folder: string) {
	const at = (...parts: string[]): string => path.join(folder, ...parts)
	for (const name of FOLDERS) await mkdir(at(name), { recursive: true })
	// What was half done when the server stopped is of no use to anyone.
	await rm(at(`work`), { recursive: true, force: true })
	await mkdir(at(`work`))

	const readJson = async <T>(...parts: string[]): Promise<T | undefined> => {
		try {
			return JSON.parse(await readFile(at(...parts), `utf8`)) as T
		} catch {
			return undefined
		}
	}
	let writes = 0
	/** Written beside the file and then put in its place, so it is never half. */
	const writeJson = async (
		value: unknown,
		...parts: string[]
	): Promise<void> => {
		const file = at(...parts)
		const beside = `${file}.${process.pid}.${writes++}`
		await writeFile(beside, `${JSON.stringify(value, null, `\t`)}\n`)
		await rename(beside, file)
	}
	return {
		at,
		readJson,
		writeJson,
		list: (name: string): Promise<string[]> => readdir(at(name)),
		remove: (...parts: string[]): Promise<void> =>
			rm(at(...parts), { recursive: true, force: true }),
		room: async (): Promise<{ total: number; free: number }> => {
			const { bavail, blocks, bsize } = await statfs(folder)
			return { total: blocks * bsize, free: bavail * bsize }
		},
	}
}

export function digest(...parts: (Buffer | string)[]): string {
	const hash = createHash(`sha256`)
	for (const part of parts) hash.update(part).update(`\0`)
	return hash.digest(`hex`)
}
