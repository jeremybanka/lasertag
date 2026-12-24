import assert from "node:assert/strict"
import { test } from "node:test"

import { buttonsOf, buttonToward } from "../../src/model/buttons.ts"
import {
	DISC_ROOM,
	faultsOf,
	MOST,
	pictureRate,
} from "../../src/model/checks.ts"
import type { Disc, Item } from "../../src/model/disc.ts"
import {
	broughtUp,
	chapterAt,
	clock,
	cueAt,
	cueTop,
	goalName,
	toLines,
	toOneLine,
} from "../../src/model/disc.ts"
import { toFrame } from "../../src/model/frame.ts"
import { buttonArea, highlightBoxes } from "../../src/model/highlight.ts"
import { mediaSaid, whyNot } from "../../src/model/media.ts"
import { readSubtitles } from "../../src/model/subtitles.ts"
import { box, footage, sampleDisc } from "./sample.ts"

const files = [footage(`foot1`), footage(`foot2`)]

test(`a group that leads somewhere is one button`, () => {
	const { menus } = sampleDisc()
	assert.deepEqual(
		buttonsOf(menus[1]!.items).map(({ id }) => id),
		[`noon`, `night`, `back`],
	)
})

test(`the remote goes to the nearest button that way, or stays`, () => {
	const at = (x: number, y: number) => ({ box: box(x, y, 100, 50) })
	const buttons = [at(100, 100), at(100, 200), at(400, 110), at(420, 400)]
	assert.equal(buttonToward(buttons, 0, `down`), 1)
	assert.equal(buttonToward(buttons, 0, `right`), 2)
	assert.equal(buttonToward(buttons, 2, `left`), 0)
	assert.equal(buttonToward(buttons, 0, `up`), 0)
})

test(`a good disc has nothing wrong with it`, () => {
	assert.deepEqual(faultsOf(sampleDisc(), files), [])
})

test(`what would not work on a player is said, and where it is`, () => {
	const disc = sampleDisc()
	const [main, scenes] = disc.menus
	const change = (item: Item, what: Partial<Item>): void => {
		Object.assign(item, what)
	}
	change(main!.items[1]!, { goal: { track: `day`, chapter: 9 } })
	change(main!.items[2]!, { goal: { menu: `gone` } })
	const lost = faultsOf(disc, files).filter(({ kind }) => kind === `danger`)
	assert.deepEqual(
		lost.map(({ item }) => item),
		[`play`, `more`],
	)
	// With nothing leading there any more, the other menu is out of reach.
	assert.ok(
		faultsOf(disc, files).some(
			({ kind, menu, item }) =>
				kind === `pest` && menu === scenes!.id && item === undefined,
		),
	)
	assert.ok(
		faultsOf(sampleDisc(), [files[0]!]).some(
			({ kind, track }) => kind === `danger` && track === `night`,
		),
	)
})

test(`buttons that overlap are a danger, and the bar beside one counts`, () => {
	const disc = sampleDisc()
	const [first, second] = disc.menus[0]!.items.slice(1) as [Item, Item]
	Object.assign(second, { box: box(100, 340, 300, 60) })
	const said = (): string[] =>
		faultsOf(disc, files)
			.filter(({ kind }) => kind === `danger`)
			.map(({ say }) => say)
	assert.deepEqual(said(), [`play and more overlap`])
	// Side by side, the bar of the second would be on the first.
	Object.assign(first, { box: box(100, 300, 300, 60) })
	Object.assign(second, { box: box(405, 300, 300, 60) })
	assert.deepEqual(said(), [`play and more overlap`])
	Object.assign(second, { box: box(440, 300, 300, 60) })
	assert.deepEqual(said(), [])
})

test(`a menu has as many buttons as the format has room for`, () => {
	const disc = sampleDisc()
	const [, button] = disc.menus[0]!.items
	disc.menus[0]!.items = Array.from(
		{ length: MOST.buttons.wide + 1 },
		(_, at) => ({
			...button!,
			id: `b${at}`,
			box: box(100 + (at % 5) * 200, 60 + Math.floor(at / 5) * 100, 150, 50),
		}),
	) as Item[]
	assert.ok(faultsOf(disc, files).some(({ say }) => say.includes(`over 18`)))
	disc.shape = `square`
	assert.ok(!faultsOf(disc, files).some(({ say }) => say.includes(`buttons`)))
})

test(`all the tracks go on one disc, however long they are`, () => {
	for (const minutes of [1, 60, 130, 200]) {
		const seconds = minutes * 60
		const bytes = ((pictureRate(seconds) + 192_000) * seconds) / 8
		assert.ok(bytes < DISC_ROOM, `${minutes} minutes`)
	}
})

test(`the bar stands clear of the words, and inside the button`, () => {
	const [bar] = highlightBoxes(`bar`, box(100, 50, 300, 60))
	assert.ok(bar!.x + bar!.width < 100)
	const area = buttonArea(`bar`, box(100, 50, 300, 60))
	assert.equal(area.x, bar!.x)
	assert.equal(area.x + area.width, 400)
	assert.equal(highlightBoxes(`bar`, box(4, 0, 50, 50))[0]?.x, 0)
})

test(`a wide menu is higher up on a television that is not wide`, () => {
	const disc = sampleDisc()
	const wide = toFrame(disc, box(0, 0, 1280, 720), `widescreen`)
	assert.deepEqual(wide, box(0, 0, 720, 480))
	const boxed = toFrame(disc, box(0, 0, 1280, 720), `letterbox`)
	assert.deepEqual(boxed, box(0, 60, 720, 360))
	const odd = toFrame(disc, box(101, 101, 333, 33), `widescreen`)
	for (const value of Object.values(odd)) assert.equal(value % 2, 0)
})

test(`times, chapters and goals are found and said`, () => {
	const disc = sampleDisc()
	const [day] = disc.tracks
	assert.equal(chapterAt(day!, 19.9), 0)
	assert.equal(chapterAt(day!, 20), 1)
	assert.equal(cueAt(day!, 6)?.words, `good morning`)
	assert.equal(cueAt(day!, 8), undefined)
	assert.equal(clock(65.44), `1:05.4`)
	assert.equal(goalName(disc, { track: `day`, chapter: 1 }), `day, noon`)
	assert.equal(goalName(disc, undefined), `nowhere`)
	assert.equal(toLines(toOneLine(`two\nlines`)), `two\nlines`)
})

test(`a disc from before shadows keeps its outline, or its plate`, () => {
	const disc = sampleDisc()
	const { shadow, ...rest } = disc.look
	const old = (ground: string): Disc =>
		({ ...disc, look: { ...rest, size: 66, ground } }) as unknown as Disc
	const { look } = broughtUp(old(`outline`))
	assert.equal(look.ground, `shadow`)
	assert.deepEqual(look.shadow, { ...shadow, spread: 6 })
	assert.equal(look.size, 66)
	assert.equal(broughtUp(old(`plate`)).look.ground, `plate`)
	assert.deepEqual(broughtUp(disc), disc)
})

test(`subtitles end at the same place however many lines they have`, () => {
	const { look } = sampleDisc()
	const at = { ...look, size: 40, bottom: 640 }
	assert.equal(cueTop(at, 1), 590)
	assert.equal(cueTop(at, 3), 490)
	// At the top of the picture there is nowhere to go but down.
	assert.equal(cueTop({ ...at, bottom: 60 }, 2), 0)
})

test(`a disc from when subtitles were placed by their top keeps the place`, () => {
	const disc = sampleDisc()
	const { bottom: _, ...rest } = disc.look
	const old = (y: number): Disc =>
		({ ...disc, look: { ...rest, size: 44, y } }) as unknown as Disc
	const { look } = broughtUp(old(600))
	assert.equal(cueTop(look, 1), 600)
	assert.equal(`y` in look, false)
	assert.equal(broughtUp(old(680)).look.bottom, 720)
})

test(`subtitles are read, and what is not one is left out`, () => {
	let next = 0
	const text = [
		`\uFEFF1`,
		`00:00:02,500 --> 00:00:04,000`,
		`<i>Hello</i>`,
		`there`,
		``,
		`not a subtitle`,
		``,
		`2`,
		`00:01:00.000 --> 00:00:59.000`,
		`backwards`,
		``,
		`3`,
		`01:00:00,1 --> 01:00:02,000`,
		`{\\an8}late`,
	].join(`\r\n`)
	assert.deepEqual(
		readSubtitles(text, () => `s${next++}`),
		[
			{ id: `s0`, from: 2.5, to: 4, words: `Hello\nthere` },
			{ id: `s1`, from: 3600.1, to: 3602, words: `late` },
		],
	)
})

test(`a disc in a drive will do only if it is blank, and big enough`, () => {
	const blank = { state: `blank`, type: `DVD+R`, bytes: 4_700_000_000 } as const
	assert.equal(whyNot(blank, 4e9), undefined)
	assert.match(whyNot(blank, 5e9) ?? ``, /too small/)
	assert.match(whyNot({ state: `written` }, 1) ?? ``, /not blank/)
	assert.match(whyNot({ state: `absent` }, 1) ?? ``, /put in/)
	const drive = { id: `d`, name: `d`, model: ``, host: ``, online: true }
	assert.equal(mediaSaid({ ...drive, media: blank }), `blank DVD+R, 4.7 GB`)
	assert.equal(mediaSaid({ ...drive, media: { state: `absent` } }), `empty`)
	assert.equal(mediaSaid({ ...drive, online: false, media: blank }), `away`)
})
