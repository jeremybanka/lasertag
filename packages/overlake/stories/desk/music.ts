import { atom, getState, resetState, selector, setState } from "atom.io"

import { desk } from "../../src/desk/desk.ts"
import type { RowCommand } from "../../src/desk/desk-list.ts"
import { deskList, duplicate, mark, remove } from "../../src/desk/desk-list.ts"

/* cspell:disable -- invented songs, artists and halls */

type Song = {
	id: string
	title: string
	artist: string
	album: string
	seconds: number
	loved: boolean
}
type Show = {
	id: string
	artist: string
	hall: string
	date: string
	doors: string
	going: boolean
}

const ALBUMS: [album: string, artist: string, songs: string[]][] = [
	[
		`Lowercase`,
		`Mira Sol`,
		[`Kerning`, `Halftone`, `Small Hours`, `Ordinary Light`],
	],
	[
		`All Stations`,
		`The Wayfinders`,
		[`Slow Signal`, `Second Platform`, `Last Departure`, `Night Timetable`],
	],
	[`Soft Edges`, `Quiet Cars`, [`Low Tide`, `Blue Hour`, `Glass Elevator`]],
	[`Northbound`, `Half Past`, [`Paper Lanterns`, `Foundry Row`, `Points`]],
]

const songsAtom = atom<Song[]>({
	key: `musicSongs`,
	default: ALBUMS.flatMap(([album, artist, titles], a) =>
		titles.map((title, n) => ({
			id: `song-${a}-${n}`,
			title,
			artist,
			album,
			seconds: 150 + ((a * 71 + n * 43) % 160),
			loved: (a + n) % 4 === 1,
		})),
	),
})
/** What is to be played: the first of them is playing. */
const queueAtom = atom<Song[]>({
	key: `musicQueue`,
	default: getState(songsAtom)
		.slice(4, 9)
		.map((song) => ({ ...song, id: `up-${song.id}` })),
})
const showsAtom = atom<Show[]>({
	key: `musicShows`,
	default: [
		[`Mira Sol`, `Foundry Hall`, `4 Dec`, `19:30`],
		[`Quiet Cars`, `The Depot`, `9 Dec`, `20:00`],
		[`Half Past`, `Harbour Rooms`, `11 Dec`, `19:00`],
		[`The Wayfinders`, `Central Station`, `18 Dec`, `21:00`],
		[`Odd Numbers`, `The Depot`, `20 Dec`, `20:00`],
	].map(([artist = ``, hall = ``, date = ``, doors = ``], n) => ({
		id: `show-${n}`,
		artist,
		hall,
		date,
		doors,
		going: n === 1,
	})),
})

const spanOf = (seconds: number): string =>
	`${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, `0`)}`
const songLine = (song: Song) => ({
	lead: spanOf(song.seconds),
	primary: song.title,
	secondary: song.artist,
	tail: song.album,
	flagged: song.loved,
})

let queued = 0
const copyOf = (song: Song): Song => ({ ...song, id: `up-${++queued}` })
const play: RowCommand<Song> = {
	id: `play`,
	label: `play`,
	keys: [`f`],
	act: (rows) => {
		setState(queueAtom, (queue) => [...rows.map(copyOf), ...queue.slice(1)])
		return `playing`
	},
}
const enqueue: RowCommand<Song> = {
	id: `queue`,
	label: `queue`,
	keys: [`r`],
	act: (rows) => {
		setState(queueAtom, (queue) => [...queue, ...rows.map(copyOf)])
		return `queued`
	},
}

const songs = deskList({
	rows: songsAtom,
	line: songLine,
	commands: [
		play,
		enqueue,
		mark(songsAtom, {
			id: `love`,
			label: `love`,
			keys: [`t`],
			field: `loved`,
			said: [`loved`, `not loved`],
		}),
	],
})
const queue = deskList({
	rows: queueAtom,
	line: songLine,
	commands: [remove(queueAtom), duplicate(queueAtom)],
})
const shows = deskList({
	rows: showsAtom,
	line: (show) => ({
		lead: show.date,
		primary: show.artist,
		secondary: show.hall,
		tail: show.doors,
		flagged: show.going,
		someone: true,
	}),
	commands: [
		mark(showsAtom, {
			id: `going`,
			label: `going`,
			keys: [`g`],
			field: `going`,
			said: [`going`, `not going`],
		}),
	],
})

/** Somebody's music: a second desk, with nothing of the first one in it. */
export const music = desk({
	key: `music`,
	places: [
		{
			name: `library`,
			count: selector<string>({
				key: `musicCount`,
				get: ({ get }) => `${get(queueAtom).length} queued`,
			}),
			news: selector<string[]>({
				key: `musicNews`,
				get: ({ get }) => {
					const [now, next] = get(queueAtom)
					return [
						now === undefined ? `Nothing playing` : `Playing: ${now.title}`,
						next === undefined ? `Nothing after it` : `Next: ${next.title}`,
					]
				},
			}),
			columns: [
				{
					weight: 5,
					views: { songs, loved: songs.only((song) => song.loved) },
				},
				{ weight: 3, views: { queue } },
			],
		},
		{
			name: `shows`,
			count: `5 near you`,
			news: [`Mira Sol, Foundry Hall`, `Quiet Cars, The Depot`],
			columns: [
				{ views: { "near you": shows, going: shows.only((it) => it.going) } },
			],
		},
	],
	commands: [
		{
			id: `skip`,
			label: `skip song`,
			title: `skip to the next song`,
			keys: [`n`],
			words: [`next`],
			run: () => setState(queueAtom, (queue) => queue.slice(1)),
		},
	],
})

/** Put the music back as it was, and the reader at the first place. */
export function resetMusic(): void {
	for (const token of [songsAtom, queueAtom, showsAtom]) resetState(token)
	music.reset()
}
