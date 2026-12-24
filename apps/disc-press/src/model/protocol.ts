/** What the server and the page say to each other. */
import type { Disc } from "./disc.ts"

/** A file of video that was given to the server. */
export type Footage = {
	id: string
	name: string
	bytes: number
	seconds: number
	/** As it is shown, which its own pixels may not be: 16 / 9. */
	aspect: number
	height: number
	sound: boolean
	state: `failed` | `reading` | `ready`
	/** How much of its preview is made, from 0 to 1. A browser plays that. */
	preview: number
	error?: string | undefined
}

/** A disc's name, for the list of them. */
export type DiscCard = { id: string; name: string; changed: number }

/** A disc as it is saved. `edition` goes up by one each time. */
export type SavedDisc = { disc: Disc; edition: number; changed: number }

/** An image of a disc, that a drive can burn. */
export type Pressing = {
	/** Of one pressed here, worked out from all that is on it. */
	id: string
	/** The disc it was pressed from, if it was not brought here. */
	disc?: string | undefined
	name: string
	state: `failed` | `pressing` | `ready`
	/** What is being done now: `encoding a long day`. */
	step: string
	/** From 0 to 1. */
	progress: number
	bytes: number
	made: number
	error?: string | undefined
}

export type Media = {
	state: `absent` | `appendable` | `blank` | `unknown` | `written`
	/** `DVD+R`. */
	type?: string | undefined
	bytes?: number | undefined
	/** The name of the disc that is in it. */
	label?: string | undefined
}

export type Drive = {
	id: string
	name: string
	model: string
	/** The machine it is in. */
	host: string
	online: boolean
	media: Media
}

export type BurnState =
	| `burning`
	| `checking`
	| `copying`
	| `done`
	| `failed`
	| `needs a disc`
	| `waiting`

export type Burn = {
	id: string
	/** The pressing's id, if this server made it. */
	pressing?: string | undefined
	name: string
	drive: string
	state: BurnState
	/** From 0 to 1, of what it is doing now. */
	progress: number
	made: number
	changed: number
	error?: string | undefined
}

/** All that the page is told, whole, each time any of it changes. */
export type PressState = {
	discs: DiscCard[]
	footage: Footage[]
	pressings: Pressing[]
	drives: Drive[]
	burns: Burn[]
	/** In bytes, where the server keeps things. */
	room: { total: number; free: number }
	/** What is not installed, that something needs: `dvdauthor`. */
	missing: string[]
	/** Why the drives cannot be asked about, if they cannot. */
	drivesError?: string | undefined
	now: number
}

/** A menu as the page has drawn it, from the back to the front. */
export type PlateLayer =
	| { plate: string }
	| {
			clip: { track: string; at: number; to: number }
			/** In the disc's own pixels. */
			box: { x: number; y: number; width: number; height: number }
	  }

/** What is sent to be pressed. A plate is the id that its picture was given. */
export type PressOrder = {
	disc: Disc
	menus: Record<string, PlateLayer[]>
	/** Every subtitle's picture, by the subtitle's id. */
	cues: Record<string, string>
}

export const BURNING: readonly BurnState[] = [
	`waiting`,
	`copying`,
	`needs a disc`,
	`burning`,
	`checking`,
]
