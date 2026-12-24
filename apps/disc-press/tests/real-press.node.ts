#!/usr/bin/env node
/**
 * Presses a real disc with the real programs, burns it to a file that stands in
 * for a drive, and reads it all back. It needs everything in `PROGRAMS`, so it
 * is not one of the tests that run everywhere:
 *
 * ```bash
 * node tests/real-press.node.ts [folder to leave it in]
 * ```
 */
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import {
	mkdtemp,
	mkdir,
	readdir,
	readFile,
	rm,
	stat,
	truncate,
	writeFile,
} from "node:fs/promises"
import { tmpdir } from "node:os"
import path from "node:path"

import type { Disc } from "../src/model/disc.ts"
import { blankDisc, newId } from "../src/model/disc.ts"
import type {
	Footage,
	Pressing,
	PressOrder,
	PressState,
} from "../src/model/protocol.ts"
import { burnerHere } from "../src/server/burner-here.ts"
import { boxesPng } from "../src/server/png.ts"
import { pressServer } from "../src/server/press-server.ts"
import { missingPrograms, run } from "../src/server/tools.ts"
import { wrapFolder } from "./unit/sample.ts"

const missing = await missingPrograms()
assert.deepEqual(missing, [], `these have to be installed`)
const keep = process.argv[2]
const folder = keep ?? (await mkdtemp(path.join(tmpdir(), `disc-press-`)))
await mkdir(folder, { recursive: true })
const drive = path.join(folder, `practice.img`)
await writeFile(drive, ``)
await truncate(drive, 0)

const { close, server } = await pressServer({
	data: path.join(folder, `data`),
	run,
	missing,
	burner: ({ changed, store }) =>
		burnerHere({ store, run, changed, devices: [`stdio:${drive}`] }),
})
await new Promise<void>((ready) => server.listen(0, `127.0.0.1`, ready))
const { port } = server.address() as { port: number }

const ask = async <T>(route: string, init?: RequestInit): Promise<T> => {
	const answer = await fetch(`http://127.0.0.1:${port}${route}`, init)
	const said = (await answer.json()) as T & { error?: string }
	assert.ok(answer.ok, `${route}: ${said.error}`)
	return said
}
const post = <T>(route: string, body: unknown): Promise<T> =>
	ask<T>(route, { method: `POST`, body: JSON.stringify(body) })
const until = async <T>(
	find: (state: PressState) => T | undefined,
): Promise<T> => {
	for (;;) {
		const found = find(await ask<PressState>(`/api/state`))
		if (found !== undefined) return found
		await new Promise((next) => setTimeout(next, 200))
	}
}
const say = (words: string): void => console.log(words)

try {
	// Two pieces of footage: a wide one with sound, and a square one without.
	const make = async (name: string, args: string[]): Promise<Footage> => {
		const file = path.join(folder, name)
		await run(`ffmpeg`, [`-y`, `-hide_banner`, ...args, file])
		const { id } = await ask<Footage>(`/api/footage`, {
			method: `POST`,
			headers: { "x-name": encodeURIComponent(name) },
			body: await readFile(file),
		})
		return until(({ footage }) =>
			footage.find((each) => each.id === id && each.state !== `reading`),
		)
	}
	const wide = await make(`wide.mkv`, [
		...[`-f`, `lavfi`, `-i`, `testsrc2=s=1280x720:r=24:d=12`],
		...[`-f`, `lavfi`, `-i`, `sine=f=330:d=12`],
		...[`-c:v`, `libx264`, `-preset`, `ultrafast`, `-c:a`, `aac`],
	])
	const square = await make(`square.mp4`, [
		...[`-f`, `lavfi`, `-i`, `mandelbrot=s=640x480:r=25`, `-t`, `6`],
		...[`-c:v`, `libx264`, `-preset`, `ultrafast`, `-pix_fmt`, `yuv420p`],
	])
	assert.equal(wide.state, `ready`)
	assert.ok(Math.abs(wide.aspect - 16 / 9) < 0.01 && wide.sound)
	assert.ok(Math.abs(square.aspect - 4 / 3) < 0.01 && !square.sound)
	say(`footage read: ${wide.seconds}s and ${square.seconds}s`)

	const frame = await fetch(
		`http://127.0.0.1:${port}/api/footage/${wide.id}/frame?at=3&high=240`,
	)
	assert.equal(frame.headers.get(`content-type`), `image/jpeg`)

	const cue = { id: newId(), from: 2, to: 4, words: `hello` }
	const [feature, extra] = [newId(), newId()]
	const blank = blankDisc(`Test & Disc`)
	const main = blank.menus[0]!
	const scenes = { id: newId(), name: `scenes`, items: [] }
	const block = (x: number, y: number) =>
		({
			kind: `block`,
			tone: `light`,
			cover: 50,
			box: { x, y, width: 320, height: 60 },
		}) as const
	const disc: Disc = {
		...blank,
		look: { ...blank.look, on: true },
		tracks: [
			{
				id: feature,
				name: `feature`,
				footage: wide.id,
				from: 0,
				to: 12,
				chapters: [0, 4, 8].map((at) => ({
					id: newId(),
					name: `at ${at}`,
					at,
				})),
				cues: [cue],
				then: `next`,
			},
			{
				id: extra,
				name: `extra`,
				footage: square.id,
				from: 1,
				to: 5,
				chapters: [{ id: newId(), name: `start`, at: 1 }],
				cues: [],
				then: `menu`,
			},
		],
		menus: [
			{
				...main,
				items: [
					{
						...block(100, 400),
						id: newId(),
						name: `play`,
						goal: { track: feature, chapter: 0 },
					},
					{
						...block(100, 520),
						id: newId(),
						name: `scenes`,
						goal: { menu: scenes.id },
					},
				],
			},
			{
				...scenes,
				items: [
					{
						...block(100, 200),
						id: newId(),
						name: `two`,
						goal: { track: feature, chapter: 1 },
					},
					{
						...block(500, 200),
						id: newId(),
						name: `extra`,
						goal: { track: extra, chapter: 0 },
					},
					{
						...block(100, 520),
						id: newId(),
						name: `back`,
						goal: { menu: main.id },
					},
				],
			},
		],
	}
	const plate = async (red: number): Promise<string> => {
		const picture = boxesPng(
			720,
			480,
			[{ x: 40, y: 200, width: 300, height: 200 }],
			[red, 80, 160, 255],
		)
		const { id } = await ask<{ id: string }>(`/api/plates`, {
			method: `POST`,
			body: new Uint8Array(picture),
		})
		return id
	}
	const order: PressOrder = {
		disc,
		menus: {
			[main.id]: [
				{ plate: await plate(20) },
				{
					clip: { track: feature, at: 2, to: 5 },
					box: { x: 400, y: 100, width: 240, height: 160 },
				},
			],
			[scenes.id]: [{ plate: await plate(200) }],
		},
		cues: { [cue.id]: await plate(255) },
	}
	const pressed = async (sent: PressOrder): Promise<Pressing> => {
		const began = Date.now()
		const { id } = await post<Pressing>(`/api/pressings`, sent)
		const done = await until(({ pressings }) =>
			pressings.find((each) => each.id === id && each.state !== `pressing`),
		)
		assert.equal(done.state, `ready`, done.error)
		say(
			`pressed ${done.id} in ${((Date.now() - began) / 1000).toFixed(1)}s: ${done.bytes} bytes`,
		)
		return done
	}
	const first = await pressed(order)
	assert.equal((await post<Pressing>(`/api/pressings`, order)).id, first.id)
	const second = await pressed({
		...order,
		disc: { ...disc, name: `Test Two` },
	})
	assert.notEqual(second.id, first.id)

	const image = path.join(folder, `data`, `pressings`, first.id, `disc.iso`)
	const found = spawnSync(`lsdvd`, [`-c`, `-s`, image], { encoding: `utf8` })
	if (found.error === undefined) {
		say(found.stdout)
		assert.match(found.stdout, /Disc Title: TEST_DISC/)
		assert.match(found.stdout, /Title: 01, Length: 00:00:1[12].*Chapters: 03/)
		assert.match(found.stdout, /Title: 02, Length: 00:00:0[34].*Chapters: 01/)
	}

	const { drives } = await ask<PressState>(`/api/state`)
	say(`drives: ${JSON.stringify(drives)}`)
	const { id: burn } = await post<{ id: string }>(`/api/burns`, {
		pressing: first.id,
		drive: drives[0]?.id,
	})
	const burned = await until(({ burns }) =>
		burns.find(
			(each) =>
				each.id === burn &&
				[`done`, `failed`, `needs a disc`].includes(each.state),
		),
	)
	assert.equal(burned.state, `done`, burned.error)
	const [made, wrote] = await Promise.all([readFile(image), readFile(drive)])
	assert.ok(
		wrote.subarray(0, made.length).equals(made),
		`the disc is not the image`,
	)
	say(`burned ${(await stat(drive)).size} bytes, and they are the same`)

	// A folder, as a game for an old Windows is. It is read back by the names
	// that Windows sees, which are not the ones that Linux would sooner use.
	const files: Record<string, string> = {
		"autorun.inf": `[autorun]\r\nopen=Setup.exe\r\n`,
		"Setup.exe": `run`.repeat(1_000_000),
		"Data/A Long Folder Name/D\u00e9j\u00e0 vu \u65e5\u672c.txt": `again`,
		"Data/a_file_with_a_long_name_1.dat": `1`,
		"Data/a_file_with_a_long_name_2.dat": `2`,
		"a/b/c/d/e/f/g/h/i/j/deep.txt": `deep`,
		[`Data/${`n`.repeat(99)}.txt`]: `long`,
		"empty.dat": ``,
	}
	const { body, listing } = wrapFolder(files)
	const { id: packing } = await ask<Pressing>(`/api/folders`, {
		method: `POST`,
		headers: { "x-name": `Old%20Game`, "x-listing": `${listing}` },
		body,
	})
	const packed = await until(({ pressings }) =>
		pressings.find((each) => each.id === packing && each.state !== `pressing`),
	)
	assert.equal(packed.state, `ready`, packed.error)
	const game = path.join(folder, `data`, `pressings`, packing, `disc.iso`)
	const back = path.join(folder, `back`)
	await run(`xorriso`, [
		...[`-read_fs`, `norock`, `-indev`, game, `-osirrox`, `on`],
		...[`-extract`, `/`, back],
	])
	const there = await readdir(back, { recursive: true, withFileTypes: true })
	assert.equal(
		there.filter((each) => each.isFile()).length,
		Object.keys(files).length,
	)
	for (const [name, words] of Object.entries(files)) {
		const file = path.join(back, name)
		assert.equal(await readFile(file, `utf8`), words, name)
		assert.equal((await stat(file)).mtimeMs, Date.UTC(2003, 5, 1), name)
	}
	await run(`chmod`, [`-R`, `u+w`, back])
	say(`packed a folder of ${there.length}, and read it back the same`)

	const bring = (image_: Buffer<ArrayBuffer>): Promise<Pressing> =>
		ask<Pressing>(`/api/images`, {
			method: `POST`,
			headers: { "x-name": `game.iso` },
			body: image_,
		})
	const whole = await readFile(game)
	const brought = await bring(whole)
	assert.deepEqual([brought.state, brought.bytes], [`ready`, whole.length])
	await assert.rejects(bring(whole.subarray(0, 900_000)), /cut short/)
	say(`took the image back, and not half of it`)
} finally {
	close()
	if (keep === undefined) await rm(folder, { recursive: true, force: true })
}
