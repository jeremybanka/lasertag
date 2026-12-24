/**
 * Programs that stand in for the real ones, for the tests that run where there
 * is no ffmpeg and no drive. They write what is needed and say what is needed.
 */
import { copyFile, readdir, readFile, writeFile } from "node:fs/promises"
import path from "node:path"

import type { Run } from "../src/server/tools.ts"
import { boxesPng } from "../src/server/png.ts"

export type StandIns = {
	run: Run
	/** Every program that was run, with its arguments. */
	ran: string[][]
	/** What is in the drive. */
	media: { state: `absent` | `blank` | `written` }
	/** Hold up encoding and burning for as long as this says. */
	hold: { until: Promise<void> }
}

export function standIns(): StandIns {
	const ran: string[][] = []
	const media: StandIns[`media`] = { state: `blank` }
	const hold = { until: Promise.resolve() }
	let burned = ``
	const run: Run = async (program, args, options = {}) => {
		ran.push([program, ...args])
		options.signal?.throwIfAborted()
		const last = args.at(-1) ?? ``
		switch (program) {
			case `ffprobe`:
				return JSON.stringify({
					streams: [
						{ codec_type: `video`, width: 1920, height: 1080 },
						{ codec_type: `audio` },
					],
					format: { duration: `60` },
				})
			case `ffmpeg`:
				if (last.endsWith(`.making`)) {
					options.onLine?.(`out_time_us=1000000`)
					await hold.until
					options.signal?.throwIfAborted()
				}
				await writeFile(
					last,
					last.endsWith(`.jpg`)
						? boxesPng(16, 9, [], [40, 90, 120, 255])
						: `video`,
				)
				return ``
			case `spumux`:
				await copyFile(options.from!, options.into!)
				return ``
			case `genisoimage`:
				options.onLine?.(` 50.00% done, estimate finish now`)
				await hold.until
				options.signal?.throwIfAborted()
				await writeFile(
					args[args.indexOf(`-o`) + 1]!,
					[
						`image of ${args[args.indexOf(`-V`) + 1]}`,
						// What is on a disc of files is what is asked about.
						...(args.includes(`-dvd-video`) ? [] : await filesIn(last)),
					].join(`\n`),
				)
				return ``
			case `xorriso`:
				if (args[0] === `-as`) {
					options.onLine?.(`Track 01:   1 of  4 MB written`)
					await hold.until
					await copyFile(last, burned)
					media.state = `written`
				} else burned = args[1]!.replace(/^stdio:/, ``)
				return media.state === `absent`
					? `no medium`
					: `Media current: DVD+R\nMedia status : is ${media.state}\nMedia summary: 2295104s free`
			default:
				return ``
		}
	}
	return { run, ran, media, hold }
}

async function filesIn(folder: string): Promise<string[]> {
	const all = await readdir(folder, { recursive: true, withFileTypes: true })
	const files = all
		.filter((each) => each.isFile())
		.map((each) => path.join(each.parentPath, each.name))
		.sort()
	return Promise.all(
		files.map(
			async (file) =>
				`${path.relative(folder, file)}: ${await readFile(file, `utf8`)}`,
		),
	)
}
