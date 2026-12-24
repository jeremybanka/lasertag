/** Images that were made somewhere else, and folders that are made into one. */
import { createHash } from "node:crypto"
import { createWriteStream } from "node:fs"
import { mkdir, open, utimes } from "node:fs/promises"
import path from "node:path"
import type { Readable } from "node:stream"
import { pipeline } from "node:stream/promises"

import type { Listed } from "../model/folder.ts"
import { volumeName } from "./dvd.ts"

/** A disc is read and written in blocks of this many bytes. */
const BLOCK = 2048
/** How far short an image may be: a copy of a CD can lose the padding. */
const SHORT = 300 * BLOCK

/** Take an image as it arrives, filled up to a whole block. */
export async function receiveImage(
	from: Readable,
	file: string,
): Promise<{ bytes: number; digest: string }> {
	const hash = createHash(`sha256`)
	let bytes = 0
	const count = (chunk: Buffer): Buffer => {
		bytes += chunk.length
		hash.update(chunk)
		return chunk
	}
	await pipeline(
		from,
		async function* (chunks: AsyncIterable<Buffer>) {
			for await (const chunk of chunks) yield count(chunk)
			if (bytes % BLOCK > 0) yield count(Buffer.alloc(BLOCK - (bytes % BLOCK)))
		},
		createWriteStream(file),
	)
	const fault = await imageFault(file, bytes)
	if (fault !== undefined) throw new Error(fault)
	return { bytes, digest: hash.digest(`hex`) }
}

/**
 * Why a file is not one to burn, if it is not. A disc says what it is from its
 * sixteenth block on, and one of files says there how long it is, too. A copy
 * of a CD with more than files on it, a `.bin`, has blocks of another size.
 */
async function imageFault(
	file: string,
	bytes: number,
): Promise<string | undefined> {
	const head = Buffer.alloc(32 * BLOCK)
	const handle = await open(file)
	try {
		await handle.read(head, 0, head.length, 0)
	} finally {
		await handle.close()
	}
	let known = false
	for (let at = 16 * BLOCK; at < head.length; at += BLOCK) {
		const says = head.toString(`latin1`, at + 1, at + 6)
		if ([`CD001`, `BEA01`, `NSR02`, `NSR03`].includes(says)) known = true
		if (says !== `CD001` || head[at] !== 1) continue
		const whole = head.readUInt32LE(at + 80) * BLOCK
		if (whole - bytes > SHORT)
			return `it is cut short: it has ${megabytes(bytes)} of its ${megabytes(whole)}`
	}
	return known ? undefined : `it is not an image that a disc can be burned from`
}

const megabytes = (bytes: number): string => `${Math.ceil(bytes / 1e6)} MB`

/** Take the files of a folder, which arrive as one, end to end. */
export async function receiveFolder(
	from: Readable,
	/** How many bytes come first, that say what the files are. */
	long: number,
	readListing: (said: string) => Listed[],
	folder: string,
): Promise<void> {
	const chunks = from[Symbol.asyncIterator]() as AsyncIterator<Buffer>
	let rest: Buffer = Buffer.alloc(0)
	async function* take(bytes: number): AsyncGenerator<Buffer> {
		for (let left = bytes; left > 0;) {
			if (rest.length === 0) {
				const next = await chunks.next()
				if (next.done === true) throw new Error(`the folder is cut short`)
				rest = next.value
			}
			const part = rest.subarray(0, left)
			rest = rest.subarray(part.length)
			left -= part.length
			yield part
		}
	}
	const said: Buffer[] = []
	for await (const part of take(long)) said.push(part)
	const files = readListing(Buffer.concat(said).toString(`utf8`))
	for (const { bytes, changed, path: inside } of files) {
		const file = path.join(folder, inside)
		await mkdir(path.dirname(file), { recursive: true })
		await pipeline(take(bytes), createWriteStream(file))
		await utimes(file, changed / 1000, changed / 1000)
	}
}

/**
 * How a folder is made into an image that Windows has read since 95: ISO 9660,
 * with its names as they are in Joliet.
 */
export function folderArgs(
	name: string,
	folder: string,
	file: string,
): string[] {
	return [
		...[`-J`, `-joliet-long`, `-iso-level`, `3`, `-D`],
		...[`-input-charset`, `utf-8`, `-V`, volumeName(name), `-o`, file, folder],
	]
}

/** How much of the image is made, from 0 to 1, if a line says so. */
export function imageDone(line: string): number | undefined {
	const done = /([\d.]+)% done/.exec(line)?.[1]
	return done === undefined ? undefined : Number(done) / 100
}
