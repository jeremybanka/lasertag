/*
 * A disc, said in the words of `dvdauthor` and `spumux`. All of it is pure:
 * it is given a disc, and gives back what the programs are to read.
 *
 * Everything is in one title set, menus and all, because only a menu in the
 * same set as a track may go to a chapter of it. So every track is encoded
 * alike, in the disc's one shape.
 */
import type { Button, Way } from "../model/buttons.ts"
import { buttonsOf, buttonToward, WAYS } from "../model/buttons.ts"
import type { Cue, Disc, Goal, Menu, Track } from "../model/disc.ts"
import { FRAME } from "../model/disc.ts"
import type { Screen } from "../model/frame.ts"
import { screensOf, toFrame } from "../model/frame.ts"
import {
	buttonArea,
	highlightBoxes,
	highlightCover,
} from "../model/highlight.ts"
import type { Paint } from "./png.ts"
import { boxesPng } from "./png.ts"

function paintOf(color: string, cover: number): Paint {
	const value = Number.parseInt(color.slice(1), 16)
	return [
		(value >> 16) & 255,
		(value >> 8) & 255,
		value & 255,
		Math.round(cover * 255),
	]
}

/** The highlight of every button of a menu. A player shows one at a time. */
export function highlightPng(disc: Disc, menu: Menu, screen: Screen): Buffer {
	const { color, look } = disc.highlight
	const boxes = buttonsOf(menu.items).flatMap(({ box }) =>
		highlightBoxes(look, box).map((each) => toFrame(disc, each, screen)),
	)
	const paint = paintOf(color, highlightCover(look))
	return boxesPng(FRAME.width, FRAME.height, boxes, paint)
}

function escapeXml(text: string): string {
	return text
		.replaceAll(`&`, `&amp;`)
		.replaceAll(`<`, `&lt;`)
		.replaceAll(`>`, `&gt;`)
		.replaceAll(`"`, `&quot;`)
}

/**
 * `01:02:03.45`, as spumux has times.
 *
 * @internal
 */
export function spuTime(seconds: number): string {
	const hundredths = Math.round(Math.max(0, seconds) * 100)
	const two = (value: number): string => String(value).padStart(2, `0`)
	return [
		two(Math.floor(hundredths / 360_000)),
		two(Math.floor(hundredths / 6000) % 60),
		`${two(Math.floor(hundredths / 100) % 60)}.${two(hundredths % 100)}`,
	].join(`:`)
}

/** What spumux is told of a menu: its highlights, and how the remote goes. */
export function menuSpu(
	disc: Disc,
	menu: Menu,
	screen: Screen,
	picture: string,
): string {
	const buttons = buttonsOf(menu.items)
	const file = escapeXml(picture)
	const line = (button: Button, index: number): string => {
		const { x, y, width, height } = toFrame(
			disc,
			buttonArea(disc.highlight.look, button.box),
			screen,
		)
		const ways = (Object.keys(WAYS) as Way[]).map(
			(way) => `${way}="b${buttonToward(buttons, index, way) + 1}"`,
		)
		return `\t\t\t<button name="b${index + 1}" x0="${x}" y0="${y}" x1="${x + width}" y1="${y + height}" ${ways.join(` `)} />`
	}
	return [
		`<subpictures format="NTSC">`,
		`\t<stream>`,
		`\t\t<spu start="00:00:00.00" force="yes" highlight="${file}" select="${file}">`,
		...buttons.map(line),
		`\t\t</spu>`,
		`\t</stream>`,
		`</subpictures>`,
	].join(`\n`)
}

/** The subtitles that are on while a track is, timed from where it begins. */
export function cuesOf(track: Track): Cue[] {
	return track.cues.flatMap((cue) => {
		const from = Math.max(cue.from, track.from) - track.from
		const to = Math.min(cue.to, track.to) - track.from
		return to - from < 0.1 ? [] : [{ ...cue, from, to }]
	})
}

/** What spumux is told of a track's subtitles, each a picture of its own. */
export function cuesSpu(
	cues: readonly Cue[],
	picture: (cue: Cue) => string,
): string {
	return [
		`<subpictures format="NTSC">`,
		`\t<stream>`,
		...cues.map(
			(cue) =>
				`\t\t<spu start="${spuTime(cue.from)}" end="${spuTime(cue.to)}" image="${escapeXml(picture(cue))}" />`,
		),
		`\t</stream>`,
		`</subpictures>`,
	].join(`\n`)
}

/**
 * How many subtitles spumux left out. One with too much in it is not an error
 * to spumux: it says so, goes on, and the disc has a line less.
 */
export function skippedOf(said: string): number {
	return Number(/(\d+) subtitles skipped/.exec(said)?.[1] ?? 0)
}

function command(disc: Disc, goal: Goal): string {
	if (`menu` in goal) {
		const menu = disc.menus.findIndex(({ id }) => id === goal.menu)
		return `jump menu ${menu + 1};`
	}
	const track = disc.tracks.findIndex(({ id }) => id === goal.track)
	return `jump title ${track + 1} chapter ${goal.chapter + 1};`
}

/** What each menu and track is, once it is encoded. */
export type Parts = {
	menus: readonly { file: string; loops: boolean }[]
	tracks: readonly string[]
}

/** What dvdauthor is told: the whole disc, and where everything leads. */
export function discXml(disc: Disc, parts: Parts): string {
	const aspect = disc.shape === `wide` ? `16:9` : `4:3`
	const only = disc.shape === `wide` ? ` widescreen="nopanscan"` : ``
	const video = `<video format="ntsc" aspect="${aspect}" resolution="${FRAME.width}x${FRAME.height}"${only} />`
	const streams = (own: boolean): string =>
		screensOf(disc)
			.map(
				(screen, index) =>
					`<stream id="${own ? index : 0}" mode="${screen}" />`,
			)
			.join(``)
	const said = disc.tracks.some((track) => cuesOf(track).length > 0)
	const first = disc.look.on ? `subtitle=64; ` : ``

	const menus = disc.menus.map((menu, index) => {
		const { file, loops } = parts.menus[index]!
		return [
			`\t\t\t<pgc${index === 0 ? ` entry="root"` : ``}${loops ? `` : ` pause="inf"`}>`,
			`\t\t\t\t<vob file="${escapeXml(file)}"${loops ? `` : ` pause="inf"`} />`,
			...buttonsOf(menu.items).map(
				({ goal }, button) =>
					`\t\t\t\t<button name="b${button + 1}">${command(disc, goal)}</button>`,
			),
			...(loops ? [`\t\t\t\t<post>jump cell 1;</post>`] : []),
			`\t\t\t</pgc>`,
		].join(`\n`)
	})
	const titles = disc.tracks.map((track, index) => {
		const marks = track.chapters.map(({ at }) =>
			Math.max(0, at - track.from).toFixed(3),
		)
		const next = track.then === `next` && disc.tracks[index + 1] !== undefined
		return [
			`\t\t\t<pgc>`,
			`\t\t\t\t<vob file="${escapeXml(parts.tracks[index]!)}" chapters="${marks.join(`,`)}" />`,
			`\t\t\t\t<post>${next ? `jump title ${index + 2};` : `call menu entry root;`}</post>`,
			`\t\t\t</pgc>`,
		].join(`\n`)
	})
	return [
		`<dvdauthor format="ntsc">`,
		`\t<vmgm><fpc>${first}jump titleset 1 menu entry root;</fpc></vmgm>`,
		`\t<titleset>`,
		`\t\t<menus lang="en">`,
		`\t\t\t${video}`,
		`\t\t\t<subpicture>${streams(true)}</subpicture>`,
		...menus,
		`\t\t</menus>`,
		`\t\t<titles>`,
		`\t\t\t${video}`,
		`\t\t\t<audio format="ac3" channels="2" />`,
		...(said
			? [`\t\t\t<subpicture lang="en">${streams(false)}</subpicture>`]
			: []),
		...titles,
		`\t\t</titles>`,
		`\t</titleset>`,
		`</dvdauthor>`,
	].join(`\n`)
}

/** The disc's name as an image can have it: 32 capitals, figures and `_`. */
export function volumeName(name: string): string {
	const plain = name
		.normalize(`NFKD`)
		.replace(/[\u0300-\u036f]/g, ``)
		.toUpperCase()
		.replace(/[^A-Z0-9]+/g, `_`)
		.replace(/^_+|_+$/g, ``)
		.slice(0, 32)
	return plain === `` ? `DISC` : plain
}
