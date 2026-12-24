#!/usr/bin/env node
/**
 * The disc press, as a program. It is told what it needs by its environment:
 *
 * - `PRESS_DATA`: where it keeps things. `./press-data`.
 * - `PRESS_PORT`: 4600.
 * - `PRESS_PASSWORD`: what a browser has to know, as the user `press`. Without
 *   one it answers only the machine it is on.
 * - `PRESS_HOST`: the address it answers at.
 * - `PRESS_PAGE`: the built page, if it is not beside this.
 * - `PRESS_DRIVES`: which drives to use, with commas between: `/dev/sr1`.
 *   Without it, every one there is. `stdio:/tmp/practice.img` is a file to
 *   practice on.
 * - `BURNER_URL` and `BURNER_PASSWORD`: a celilo burner, to use its drives and
 *   not this machine's.
 */
import { existsSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

import { burnerAway } from "./burner-away.ts"
import { burnerHere } from "./burner-here.ts"
import { pressServer } from "./press-server.ts"
import { missingPrograms, PROGRAMS, run } from "./tools.ts"

const { env } = process
const here = path.dirname(fileURLToPath(import.meta.url))
const page = path.resolve(
	env[`PRESS_PAGE`] ??
		[`page`, `../../dist/page`]
			.map((folder) => path.join(here, folder))
			.find((folder) => existsSync(folder)) ??
		`dist/page`,
)
const away = env[`BURNER_URL`]
const password = env[`PRESS_PASSWORD`] || undefined
const host = env[`PRESS_HOST`] ?? (password === undefined ? `127.0.0.1` : `::`)
const port = Number(env[`PRESS_PORT`] ?? 4600)

const missing = (await missingPrograms()).filter(
	(name) => !(name === `xorriso` && away !== undefined),
)
for (const name of missing)
	console.warn(
		`${name} is not installed: it is for ${PROGRAMS[name as `ffmpeg`]}`,
	)

const { close, server, writing } = await pressServer({
	data: path.resolve(env[`PRESS_DATA`] ?? `press-data`),
	page: existsSync(page) ? page : undefined,
	password,
	run,
	missing,
	burner: ({ changed, pressingOf, store }) =>
		away === undefined
			? burnerHere({
					store,
					run,
					changed,
					devices: env[`PRESS_DRIVES`]?.split(`,`).filter(Boolean),
				})
			: burnerAway({
					url: away,
					password: env[`BURNER_PASSWORD`] ?? ``,
					pressingOf,
					changed,
				}),
})
server.listen(port, host, () => {
	console.log(
		`the disc press is at http://${host.includes(`:`) ? `[${host}]` : host}:${port}`,
	)
})
// Whatever goes wrong, a disc that is being written is not to be cut short.
process.on(`unhandledRejection`, (reason) => console.error(reason))
let asked = false
for (const signal of [`SIGINT`, `SIGTERM`] as const)
	process.on(signal, () => {
		const leave = (): void => {
			close()
			process.exit(0)
		}
		// Asked twice, it goes at once.
		if (asked || !writing()) {
			leave()
			return
		}
		asked = true
		console.log(`a disc is being written: it stops when that is done`)
		setInterval(() => {
			if (!writing()) leave()
		}, 500)
	})
