/** The programs that do the work, run one at a time or a few at once. */
import { spawn } from "node:child_process"
import { createReadStream, createWriteStream } from "node:fs"
import { access, constants } from "node:fs/promises"
import path from "node:path"

type RunOptions = {
	/** A file for it to read, and one for what it says. */
	from?: string
	into?: string
	cwd?: string
	signal?: AbortSignal | undefined
	/** Hears each line, from either of its voices. */
	onLine?: (line: string) => void
}

/** Runs a program to its end, and gives back all it said. */
export type Run = (
	program: string,
	args: readonly string[],
	options?: RunOptions,
) => Promise<string>

/** What it needs, and what each is for. */
export const PROGRAMS = {
	ffmpeg: `reading and encoding video`,
	ffprobe: `reading video`,
	spumux: `highlights and subtitles`,
	dvdauthor: `putting a disc together`,
	genisoimage: `making the image`,
	xorriso: `burning`,
} as const

/** As much of what a program said as is worth keeping, from the end. */
const KEPT = 20_000

export const run: Run = async (program, args, options = {}) => {
	const { cwd, from, into, onLine, signal } = options
	signal?.throwIfAborted()
	const child = spawn(program, args, {
		cwd,
		signal,
		stdio: [from === undefined ? `ignore` : `pipe`, `pipe`, `pipe`],
	})
	let said = ``
	const hear = (stream: NodeJS.ReadableStream | null): void => {
		let rest = ``
		stream?.setEncoding(`utf8`)
		stream?.on(`data`, (text: string) => {
			said = (said + text).slice(-KEPT)
			if (onLine === undefined) return
			// A program that counts up writes over its line with a return.
			const lines = (rest + text).split(/[\r\n]+/)
			rest = lines.pop() ?? ``
			for (const line of lines) onLine(line)
		})
		stream?.on(`end`, () => {
			if (rest !== ``) onLine?.(rest)
		})
	}
	hear(child.stderr)
	if (into === undefined) hear(child.stdout)
	const written =
		into === undefined
			? undefined
			: new Promise<void>((resolve, reject) => {
					const file = createWriteStream(into)
					file.on(`finish`, resolve)
					file.on(`error`, reject)
					child.stdout?.pipe(file)
				})
	if (from !== undefined && child.stdin !== null) {
		// One that ends early closes its ear, which is told by its exit.
		child.stdin.on(`error`, () => {})
		createReadStream(from).pipe(child.stdin)
	}
	await new Promise<void>((resolve, reject) => {
		child.on(`error`, reject)
		child.on(`close`, (code) => {
			if (code === 0) resolve()
			else {
				const last = said.trim().split(`\n`).slice(-6).join(`\n`)
				reject(new Error(`${program} stopped with ${code}: ${last}`))
			}
		})
	})
	await written
	return said
}

/** Which of the programs are not to be found. */
export async function missingPrograms(): Promise<string[]> {
	const folders = (process.env[`PATH`] ?? ``).split(path.delimiter)
	const found = await Promise.all(
		Object.keys(PROGRAMS).map(async (name) => {
			const tries = folders.map((folder) =>
				access(path.join(folder, name), constants.X_OK),
			)
			return Promise.any(tries).then(
				() => undefined,
				() => name,
			)
		}),
	)
	return found.filter((name) => name !== undefined)
}

/** Lets a few things go on at once, and has the rest wait their turn. */
export function turnstile(
	most: number,
): <T>(work: () => Promise<T>) => Promise<T> {
	let busy = 0
	const waiting: (() => void)[] = []
	return async (work) => {
		if (busy >= most) await new Promise<void>((next) => waiting.push(next))
		busy++
		try {
			return await work()
		} finally {
			busy--
			waiting.shift()?.()
		}
	}
}
