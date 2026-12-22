/** Things a desktop screen holds, to see each treatment doing a real job. */

const at = (x: number, y: number, w: number, extra = ``) =>
	`style="left:${x}%;top:${y}%;width:${w}%;${extra}"`

export function hero(
	x: number,
	y: number,
	w: number,
	title: string,
	sub = ``,
	onSky = false,
): string {
	return `<header class="at ${onSky ? `on-sky` : ``}" ${at(x, y, w)}><h1 data-clear>${title}</h1>${sub ? `<p class="sub" data-clear>${sub}</p>` : ``}</header>`
}

export function list(
	x: number,
	y: number,
	w: number,
	head: string,
	rows: [string, string][],
): string {
	return `<section class="at" ${at(x, y, w)} data-clear><h2>${head}</h2><ul class="rows">${rows
		.map(([a, b]) => `<li tabindex="-1"><b>${a}</b><span>${b}</span></li>`)
		.join(``)}</ul></section>`
}

export function prose(x: number, y: number, w: number, columns = 2): string {
	return `<article class="at prose" data-clear ${at(x, y, w, `columns:${columns}`)}><p>The trail leaves the village behind the station, drops under the highway and then takes its time. For the first mile there is always the sound of the road, and after that there is only the creek.</p><p>Most people turn round at the footbridge. Past it the path narrows, the cedars give way to fir, and the land starts to climb in long, even steps that look gentle on the map.</p><p>Carry water. The last tap is at the meadow, and it is shut off from the first frost until April.</p></article>`
}

export const AGENDA: [string, string][] = [
	[`Standup`, `9:30 – 9:45`],
	[`Trail survey, east ridge`, `10:00 – 12:30`],
	[`Lunch with Wren`, `12:45 · the boathouse`],
	[`Map proofs due`, `4:00`],
]

export const MAIL: [string, string][] = [
	[`Wren Okafor`, `Contours for sheet 14 are in`],
	[`Ridge Office`, `Gate closed until Thursday`],
	[`Pilar Anand`, `Re: the north approach`],
	[`Tomas Lind`, `Three photos from the lookout`],
	[`Station Desk`, `Your parcel is at window 2`],
]

export const FILES: [string, string][] = [
	[`sheet-14-contours`, `today · 4.2 MB`],
	[`lookout-panorama`, `yesterday · 18 MB`],
	[`signage-draft-c`, `Friday · 860 KB`],
	[`winter-closures`, `2 Dec · 44 KB`],
]

export const HOURS = `<ol class="hours at" style="left:6%;bottom:9%;width:46%" data-clear>${[
	[`now`, `7°`],
	[`3 pm`, `8°`],
	[`5 pm`, `6°`],
	[`7 pm`, `4°`],
	[`9 pm`, `3°`],
	[`11 pm`, `2°`],
]
	.map(([a, b]) => `<li><b>${b}</b><span>${a}</span></li>`)
	.join(``)}</ol>`

export const PLAYER = `<section class="at player" style="left:6%;bottom:9%;width:44%" data-clear><h2>now playing</h2><p class="track">the long way down</p><p class="sub">Halden Street, <i>Switchbacks</i></p><div class="bar"><i></i></div><p class="times"><span>1:48</span><span>4:12</span></p></section>`

type Tile = {
	t: string
	n?: string
	body?: string
	wide?: boolean
	window?: boolean
	lean?: number
	well?: string
}

const TILES: Tile[] = [
	{ t: `mail`, n: `5`, body: `Contours for sheet 14 are in`, wide: true },
	{ t: `calendar`, n: `15` },
	{ t: `weather`, n: `7°` },
	{ t: `maps` },
	{ t: `photos`, wide: true, body: `Three from the lookout` },
	{ t: `messages`, n: `2` },
	{ t: `music`, wide: true, body: `the long way down` },
	{ t: `notes` },
	{ t: `people` },
	{ t: `trail log`, wide: true, body: `11.4 miles this week` },
	{ t: `camera` },
	{ t: `clock`, n: `7:42` },
	{ t: `files` },
	{ t: `transit`, wide: true, body: `Village Station, 4 min` },
	{ t: `reading`, n: `3` },
	{ t: `radio` },
	{ t: `permits`, wide: true, body: `East ridge, through Sunday` },
	{ t: `settings` },
	{ t: `tides`, n: `2.1` },
]

type TileOptions = {
	lean?: number
	well?: string
	columns?: number
	/** A picture for a tile, from its name, in place of its news. */
	art?: (name: string, open: boolean) => string
}

function wall(
	pick: (index: number, wide: boolean) => boolean,
	options: TileOptions,
): string {
	return [...TILES, ...TILES]
		.map((tile, i) => {
			const open = pick(i, tile.wide ?? false)
			const lean = options.lean ?? 0
			const news =
				options.art?.(tile.t, open) ??
				`${tile.n ? `<b>${tile.n}</b>` : ``}${tile.body ? `<p>${tile.body}</p>` : ``}`
			return `<li class="${tile.wide ? `wide` : ``} ${open ? `open on-sky` : `flat`} ${lean ? `leans` : ``}" ${open ? `data-window data-lean="${lean}" ${options.well ? `data-well="${options.well}"` : ``}` : ``} style="--lean:${lean}">${news}<span>${tile.t}</span></li>`
		})
		.join(``)
}

/** A wall of tiles. `pick` says which of them are windows onto the sky. */
export function tiles(
	x: number,
	w: number,
	pick: (index: number, wide: boolean) => boolean,
	options: TileOptions = {},
): string {
	return `<div class="at scroll" style="left:${x}%;top:0;width:${w}%;height:100%"><ul class="tiles" style="--columns:${options.columns ?? 6}">${wall(pick, options)}</ul></div>`
}

/**
 * A wall of tiles on a slanted plane. The plane itself is what scrolls, so
 * the tiles travel along its slant.
 */
export function planeTiles(options: {
	place: string
	transform: string
	gaps: [across: string, down: string]
	columns: number
	/** Stand the words straight again, against this much lean in radians. */
	upright?: number
}): string {
	const { place, transform, gaps, columns, upright } = options
	return `<div class="plane" data-plane style="${place};transform:${transform}"><ul class="tiles ${upright ? `upright-words` : ``}" style="--columns:${columns};--gap-x:${gaps[0]};--gap-y:${gaps[1]};--unlean:${upright ?? 0}rad">${wall(() => true, {})}</ul></div>`
}

export function rail(active = 1): string {
	return `<nav class="rail">${[`all`, `inbox`, `flagged`, `drafts`, `sent`]
		.map((name, i) => `<a class="${i === active ? `on` : ``}">${name}</a>`)
		.join(``)}</nav>`
}

/** Flat at the edges with a band of sky across the head. */
export const CALENDAR = `<div class="at pop" style="left:35%;top:16%;width:30%"><div class="pop-head on-sky" data-window><p>december</p><strong>15</strong></div><ol class="days">${Array.from(
	{ length: 35 },
	(_, i) =>
		`<li class="${i === 15 ? `on` : ``} ${i < 1 || i > 31 ? `dim` : ``}">${i < 1 ? 30 : i > 31 ? i - 31 : i}</li>`,
).join(``)}</ol></div>`

export const JUMP = `<div class="at jump" style="left:29%;top:14%;width:42%">${`abcdefghijklmnopqrstuvwxyz#?`
	.split("")
	.map((letter, i) =>
		[3, 8, 16, 20, 23, 24, 27].includes(i)
			? `<span class="none">${letter}</span>`
			: `<span class="on-sky" data-window>${letter}</span>`,
	)
	.join(``)}</div>`

export const DIALOG = `<div class="at pop dialog" style="left:0;top:36%;width:100%"><i class="slot" data-window data-lean="0.577" style="left:-20%;width:46%"></i><div class="dialog-body"><h2>Delete sheet 14?</h2><p>It goes from every device, and the contours with it.</p><p class="buttons"><button tabindex="-1" class="solid">delete</button><button tabindex="-1">keep</button></p></div></div>`

export const PALETTE = `<div class="at pop palette" style="left:27%;top:18%;width:46%"><div class="pop-head on-sky" data-window data-lean="0"><strong>go to ri▏</strong></div><ul class="rows"><li class="on"><b>Ridge Office</b><span>mail</span></li><li><b>East ridge survey</b><span>calendar</span></li><li><b>ridge-profile</b><span>files</span></li><li><b>Riverside gate</b><span>maps</span></li></ul></div>`

export const PAGE_BEHIND =
	`<div class="dimmed">` +
	hero(6, 8, 60, `inbox`) +
	list(6, 30, 24, `today`, MAIL) +
	prose(36, 34, 56) +
	`</div>`
