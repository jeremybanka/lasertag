/** What the server tells the programs that make a disc. */
import assert from "node:assert/strict"
import { test } from "node:test"
import { inflateSync } from "node:zlib"

import { readAway } from "../../src/server/burner-away.ts"
import { readMedia, readWritten } from "../../src/server/burner.ts"
import {
	cuesOf,
	discXml,
	menuSpu,
	skippedOf,
	spuTime,
	volumeName,
} from "../../src/server/dvd.ts"
import { boxesPng } from "../../src/server/png.ts"
import {
	coverCrop,
	menuArgs,
	readProbe,
	secondsDone,
	trackArgs,
} from "../../src/server/video.ts"
import { box, footage, sampleDisc } from "./sample.ts"

const after = (args: readonly string[], name: string): string | undefined =>
	args[args.indexOf(name) + 1]

test(`a disc opens at its first menu, and each button leads on`, () => {
	const disc = sampleDisc()
	const xml = discXml(disc, {
		menus: [
			{ file: `m1.mpg`, loops: false },
			{ file: `m2.mpg`, loops: true },
		],
		tracks: [`t1.mpg`, `t2 & more.mpg`],
	})
	assert.match(xml, /<fpc>jump titleset 1 menu entry root;<\/fpc>/)
	assert.match(xml, /<button name="b1">jump title 1 chapter 1;<\/button>/)
	assert.match(xml, /<button name="b2">[^<]*menu 2;<\/button>/)
	assert.match(xml, /<button name="b1">jump title 1 chapter 2;<\/button>/)
	// The first track goes on to the next. The last goes back to the menu.
	assert.match(xml, /<post>jump title 2;<\/post>/)
	assert.match(xml, /<post>call menu entry root;<\/post>/)
	assert.match(xml, /chapters="0\.000,15\.000"/)
	assert.match(xml, /t2 &amp; more\.mpg/)
	assert.equal(xml.match(/pause="inf"/g)?.length, 2)
	assert.equal(xml.match(/jump cell 1/g)?.length, 1)
	assert.match(
		discXml(
			{ ...disc, look: { ...disc.look, on: true } },
			{
				menus: [
					{ file: `a`, loops: false },
					{ file: `b`, loops: false },
				],
				tracks: [`c`, `d`],
			},
		),
		/<fpc>subtitle=64; /,
	)
})

test(`the remote's way round a menu goes on the disc`, () => {
	const disc = sampleDisc()
	const xml = menuSpu(disc, disc.menus[0]!, `widescreen`, `a.png`)
	const [first, second] = [...xml.matchAll(/<button [^>]*>/g)].map(
		([tag]) => tag,
	)
	assert.match(first!, /down="b2"/)
	assert.match(first!, /up="b1"/)
	assert.match(second!, /up="b1"/)
	// The bar, which is before the words, is part of the button: the words begin at 56.
	assert.match(first!, /x0="46"/)
})

test(`subtitles are cut to the track, and timed from where it begins`, () => {
	const [day] = sampleDisc().tracks
	assert.deepEqual(cuesOf(day!), [
		{ id: `cue1`, from: 0, to: 2, words: `good morning` },
	])
	assert.equal(spuTime(3725.5), `01:02:05.50`)
	assert.equal(spuTime(-1), `00:00:00.00`)
})

test(`a subtitle that spumux leaves out is noticed`, () => {
	const said = (lost: number): string =>
		`INFO: Found EOF in .sub file.\nINFO: 7 subtitles added, ${lost} subtitles skipped, stream: 32, offset: -0.00`
	assert.equal(skippedOf(said(0)), 0)
	assert.equal(skippedOf(said(12)), 12)
	assert.equal(skippedOf(``), 0)
})

test(`a disc's name is one that the format has letters for`, () => {
	assert.equal(volumeName(`A Day & a <Night>`), `A_DAY_A_NIGHT`)
	assert.equal(volumeName(`Été`), `ETE`)
	assert.equal(volumeName(`夜`), `DISC`)
	assert.equal(volumeName(`x`.repeat(80)).length, 32)
})

test(`a track is cut, kept in its shape, and cut into chapters`, () => {
	const disc = sampleDisc()
	const [day] = disc.tracks
	const args = trackArgs(
		disc,
		day!,
		footage(`foot1`, { aspect: 4 / 3 }),
		`in.mov`,
		6_000_000,
		`out.mpg`,
	)
	assert.equal(after(args, `-ss`), `5`)
	assert.equal(after(args, `-t`), `40`)
	assert.equal(after(args, `-force_key_frames`), `0.000,15.000`)
	assert.match(after(args, `-vf`)!, /scale=540:480,pad=720:480/)
	assert.equal(args.at(-1), `out.mpg`)
	const silent = trackArgs(
		disc,
		day!,
		footage(`foot1`, { sound: false }),
		`in.mov`,
		6_000_000,
		`out.mpg`,
	)
	assert.ok(silent.some((arg) => arg.startsWith(`anullsrc`)))
	assert.match(after(silent, `-vf`)!, /scale=720:480,/)
})

test(`a menu's plates and clips are laid over each other in order`, () => {
	const args = menuArgs(
		sampleDisc(),
		[
			{ plate: `a.png` },
			{ clip: `b.mkv`, at: { x: 10, y: 20 } },
			{ plate: `c.png` },
		],
		4,
		`menu.mpg`,
	)
	const files = args.filter((_, at) => args[at - 1] === `-i`)
	assert.deepEqual(files.slice(1, 4), [`a.png`, `b.mkv`, `c.png`])
	assert.match(
		after(args, `-filter_complex`)!,
		/\[p0\]\[1:v\]overlay=0:0.*\[p1\]\[2:v\]overlay=10:20.*\[p2\]\[3:v\]overlay=0:0/,
	)
	assert.equal(after(args, `-stream_loop`), `-1`)
})

test(`a picture that fills a box is cut at its sides, or over and under`, () => {
	assert.equal(coverCrop(16 / 9, 1), `crop=in_w*0.56250:in_h`)
	assert.equal(coverCrop(1, 2), `crop=in_w:in_h*0.50000`)
})

test(`what ffprobe says is read, turned pictures and all`, () => {
	const said = (stream: object): string =>
		JSON.stringify({
			streams: [
				{ codec_type: `audio` },
				{ codec_type: `video`, width: 1920, height: 1080, ...stream },
			],
			format: { duration: `12.5` },
		})
	assert.deepEqual(readProbe(said({})), {
		seconds: 12.5,
		aspect: 16 / 9,
		height: 1080,
		sound: true,
	})
	const phone = readProbe(said({ side_data_list: [{ rotation: -90 }] }))
	assert.deepEqual([phone.aspect, phone.height], [9 / 16, 1920])
	const tape = readProbe(
		said({ width: 720, height: 480, sample_aspect_ratio: `8:9` }),
	)
	assert.ok(Math.abs(tape.aspect - 4 / 3) < 1e-9)
	assert.throws(
		() => readProbe(said({ disposition: { attached_pic: 1 } })),
		/no video/,
	)
	assert.equal(secondsDone(`out_time_us=2500000`), 2.5)
	assert.equal(secondsDone(`frame=1`), undefined)
})

test(`a highlight is a real picture, with color only in its boxes`, () => {
	const png = boxesPng(8, 4, [box(2, 1, 3, 2)], [255, 0, 0, 255])
	assert.equal(png.readUInt32BE(0), 0x89504e47)
	assert.deepEqual([png.readUInt32BE(16), png.readUInt32BE(20)], [8, 4])
	const at = png.indexOf(`IDAT`)
	const rows = inflateSync(
		png.subarray(at + 4, at + 4 + png.readUInt32BE(at - 4)),
	)
	assert.equal(rows.length, 4 * (1 + 8 * 4))
	const pixel = (x: number, y: number): number[] => [
		...rows.subarray(y * 33 + 1 + x * 4, y * 33 + 5 + x * 4),
	]
	assert.deepEqual(pixel(2, 1), [255, 0, 0, 255])
	assert.equal(pixel(1, 1)[3], 0)
})

test(`what xorriso says of a disc is read`, () => {
	const blank = readMedia(
		`Media current: DVD+R\nMedia status : is blank\nMedia summary: 0 sessions, 0 data blocks, 0 data, 4483m free\n2295104s free`,
	)
	assert.deepEqual(blank, {
		state: `blank`,
		type: `DVD+R`,
		bytes: 2295104 * 2048,
		label: undefined,
	})
	const written = readMedia(
		`Media current: DVD+R\nMedia status : is written , is closed\nVolume Id    : 'HOLIDAY'`,
	)
	assert.deepEqual([written.state, written.label], [`written`, `HOLIDAY`])
	assert.equal(readMedia(`Drive current: -outdev\nno medium`).state, `absent`)
	assert.equal(readWritten(`Track 01:   50 of  200 MB written`), 0.25)
	assert.equal(readWritten(`xorriso : UPDATE : nothing`), undefined)
})

test(`a burner somewhere else is read as if it were here`, () => {
	const { burns, drives } = readAway(
		{
			images: [],
			workers: [
				{
					id: `w1`,
					name: `iron`,
					online: true,
					drives: [
						{
							id: `sr0`,
							name: `sr0`,
							model: `LG`,
							media: { state: `blank`, type: `DVD+R`, capacityBytes: 4.7e9 },
						},
					],
				},
			],
			jobs: [
				{
					id: `j1`,
					imageName: `a day.iso`,
					imageDigest: `abc`,
					workerId: `w1`,
					driveId: `sr0`,
					status: `burning`,
					progress: 40,
					message: `writing`,
					createdAt: 1,
					updatedAt: 2,
				},
			],
		} as Parameters<typeof readAway>[0],
		(digest) => (digest === `abc` ? `mine` : undefined),
	)
	assert.deepEqual(
		[drives[0]?.id, drives[0]?.host, drives[0]?.media.bytes],
		[`w1/sr0`, `iron`, 4.7e9],
	)
	assert.deepEqual(
		[burns[0]?.pressing, burns[0]?.state, burns[0]?.progress, burns[0]?.drive],
		[`mine`, `burning`, 0.4, `w1/sr0`],
	)
})
