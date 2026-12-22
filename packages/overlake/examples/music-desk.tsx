import "overlake/globals.css"
import "overlake/components.css"

import { render } from "@atom.io/spa"
import { atom } from "atom.io"
import { desk, deskList, DeskWorld, mark, remove } from "overlake/desk"

type Song = { id: string; title: string; artist: string; loved: boolean }

const songsAtom = atom<Song[]>({
	key: `songs`,
	default: [
		{ id: `1`, title: `Night Bus`, artist: `The Platforms`, loved: true },
		{ id: `2`, title: `Slow Signal`, artist: `Quiet Cars`, loved: false },
	],
})

const songs = deskList({
	rows: songsAtom,
	line: (song) => ({
		primary: song.title,
		secondary: song.artist,
		flagged: song.loved,
	}),
	commands: [
		remove(songsAtom),
		mark(songsAtom, {
			id: `love`,
			label: `love`,
			keys: [`t`],
			field: `loved`,
			said: [`loved`, `not loved`],
		}),
	],
})

const music = desk({
	key: `music`,
	places: [
		{
			name: `library`,
			columns: [{ views: { songs, loved: songs.only((song) => song.loved) } }],
		},
	],
})

render(() => <DeskWorld of={music} />, document.body)
