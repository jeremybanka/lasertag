/**
 * What a disc is, before it is one: its menus, the tracks of video on it, and
 * where each button leads. This is what is edited, what is saved, and what the
 * server is given to press.
 *
 * A menu is laid out in the shape a television shows it in, 720 units high and
 * 1280 wide, or 960 on a disc for square televisions. A disc's own picture is
 * 720 by 480 whichever it is, of pixels that are not square, and only the
 * press works in those.
 */

/** The shape of the television it is for: 16:9 or 4:3. */
export type Shape = `square` | `wide`

export const MENU_HEIGHT = 720
const MENU_WIDTHS: Readonly<Record<Shape, number>> = {
	square: 960,
	wide: 1280,
}

/** The picture as it is kept on a disc, for a player in North America or Japan. */
export const FRAME = { width: 720, height: 480, rate: `30000/1001` } as const

export type Box = { x: number; y: number; width: number; height: number }

/** Where a button leads: to another menu, or to a chapter of a track. */
export type Goal = { menu: string } | { track: string; chapter: number }

/** The colors there are on a menu. The accent is the disc's own. */
export type Tone = `accent` | `dark` | `light`

type ItemBase = {
	id: string
	/** What the list of layers calls it. */
	name: string
	/**
	 * Where it leads, which is what makes it a button. Anything can be one, and
	 * a group is one button however much is in it.
	 */
	goal?: Goal | undefined
}

export type Words = ItemBase & {
	kind: `words`
	box: Box
	words: string
	size: number
	weight: `bold` | `light` | `regular`
	align: `center` | `left` | `right`
	tone: Tone
}

type Block = ItemBase & {
	kind: `block`
	box: Box
	tone: Tone
	/** How much it hides of what is under it, in hundredths. */
	cover: number
}

/** A piece of a track: one frame of it, or a clip that plays over and over. */
export type FootageItem = ItemBase & {
	kind: `footage`
	box: Box
	track: string
	/** The frame, or where the clip begins, in seconds of the footage. */
	at: number
	/** Where the clip ends. Without it, it is a frame, and stands still. */
	to?: number | undefined
}

export type Group = ItemBase & { kind: `group`; items: Item[] }

export type Item = Block | FootageItem | Group | Words
export type Leaf = Exclude<Item, Group>

export type Menu = {
	id: string
	name: string
	/** From the back to the front. */
	items: Item[]
}

export type Chapter = { id: string; name: string; at: number }
export type Cue = { id: string; from: number; to: number; words: string }

/** A piece of footage that goes on the disc whole, to be watched. */
export type Track = {
	id: string
	name: string
	/** The footage it is cut from: the server has the file. */
	footage: string
	/** Where it begins and ends, in seconds of the footage. */
	from: number
	to: number
	/** The first is where the track begins. Each is in seconds of the footage. */
	chapters: Chapter[]
	cues: Cue[]
	/** What comes when it is over. */
	then: `menu` | `next`
}

/**
 * The shadow of a subtitle's letters, with the parts that CSS gives one, in a
 * menu's units. With no offset and no blur, it is an outline.
 */
export type Shadow = {
	x: number
	y: number
	blur: number
	/** How much larger it is than the letters, on each side. */
	spread: number
	color: string
	/** From 0, where it is not there, to 100. */
	cover: number
}

/** How subtitles are set. A disc has four colors for them, clear included. */
export type CueLook = {
	size: number
	align: `center` | `left` | `right`
	/** Where the last line ends. Those before it are above, however many. */
	bottom: number
	/** What sets them off from the picture: a shadow, or a plate behind them. */
	ground: `plate` | `shadow`
	shadow: Shadow
	/** Whether they are on until someone turns them off, or off until on. */
	on: boolean
}

/** How the button that the remote is on is shown. */
export type Highlight = {
	look: `bar` | `frame` | `wash`
	color: string
}

export type Disc = {
	id: string
	name: string
	shape: Shape
	highlight: Highlight
	/** The first is the one a player opens at. */
	menus: Menu[]
	tracks: Track[]
	look: CueLook
}

/** How high a line of a subtitle is, for the size of its letters. */
const CUE_LINE = 1.25

export function cueLine({ size }: { size: number }): number {
	return size * CUE_LINE
}

/** Where a subtitle begins. One that is too high for its place is at the top. */
export function cueTop(look: CueLook, lines: number): number {
	return Math.max(0, look.bottom - lines * cueLine(look))
}

export function menuWidth(disc: { shape: Shape }): number {
	return MENU_WIDTHS[disc.shape]
}

/**
 * A short id. `crypto.randomUUID` is only there on a page served over https,
 * and this one is most often a plain address on a network at home.
 */
export function newId(): string {
	const bytes = crypto.getRandomValues(new Uint8Array(6))
	return Array.from(bytes, (byte) => byte.toString(36).padStart(2, `0`)).join(
		``,
	)
}

export function isGroup(item: Item): item is Group {
	return item.kind === `group`
}

export function menuNamed(
	disc: Disc,
	id: string | undefined,
): Menu | undefined {
	return disc.menus.find((menu) => menu.id === id)
}

export function trackNamed(
	disc: Disc,
	id: string | undefined,
): Track | undefined {
	return disc.tracks.find((track) => track.id === id)
}

/** Where a goal leads, in words. */
export function goalName(disc: Disc, goal: Goal | undefined): string {
	if (goal === undefined) return `nowhere`
	if (`menu` in goal) return menuNamed(disc, goal.menu)?.name ?? `a lost menu`
	const track = trackNamed(disc, goal.track)
	if (track === undefined) return `a lost track`
	const chapter = track.chapters[goal.chapter]
	return goal.chapter === 0 || chapter === undefined
		? track.name
		: `${track.name}, ${chapter.name}`
}

/** The chapter that is on at a time. */
export function chapterAt(track: Track, time: number): number {
	return Math.max(
		0,
		track.chapters.findLastIndex(({ at }) => at <= time + 1e-6),
	)
}

export function cueAt(track: Track, time: number): Cue | undefined {
	return track.cues.find(({ from, to }) => from <= time && time < to)
}

/** Seconds as a player counts them, to a tenth: 66.7 is `1:06.7`. */
export function clock(seconds: number): string {
	const tenths = Math.round(Math.max(0, seconds) * 10)
	const hours = Math.floor(tenths / 36000)
	const minutes = Math.floor(tenths / 600) % 60
	const rest = ((tenths % 600) / 10).toFixed(1).padStart(4, `0`)
	return hours === 0
		? `${minutes}:${rest}`
		: `${hours}:${String(minutes).padStart(2, `0`)}:${rest}`
}

/** The shadow that subtitles have until another is chosen: a plain outline. */
const OUTLINE: Shadow = {
	x: 0,
	y: 0,
	blur: 0,
	spread: 4,
	color: `#000000`,
	cover: 100,
}

/** A disc with one menu and nothing on it. */
export function blankDisc(name: string): Disc {
	return {
		id: newId(),
		name,
		shape: `wide`,
		highlight: { look: `bar`, color: `#f4f1ea` },
		menus: [{ id: newId(), name: `main`, items: [] }],
		tracks: [],
		look: {
			size: 44,
			align: `center`,
			bottom: 648,
			ground: `shadow`,
			shadow: OUTLINE,
			on: false,
		},
	}
}

/**
 * A disc as it is now, from one that was kept before. Subtitles had an outline
 * where they have a shadow, and were placed by the top of their first line.
 */
export function broughtUp(disc: Disc): Disc {
	const { y, ...look } = disc.look as CueLook & { y?: number }
	const { size } = look
	return {
		...disc,
		look: {
			...look,
			bottom:
				look.bottom ??
				Math.min(MENU_HEIGHT, Math.round((y ?? 600) + cueLine(look))),
			ground: look.ground === `plate` ? `plate` : `shadow`,
			shadow: look.shadow ?? { ...OUTLINE, spread: Math.round(size * 0.09) },
		},
	}
}

/** What the layers call some words: how they begin. */
export function wordsName(words: string): string {
	const [first = ``] = words.trim().split(`\n`)
	return first === `` ? `words` : first.slice(0, 32)
}

/** Words of a few lines on one, where there is a field of one line for them. */
export function toOneLine(words: string): string {
	return words.replaceAll(`\n`, ` / `)
}
export function toLines(line: string): string {
	return line.replaceAll(/ \/ ?/g, `\n`)
}

/** `1 chapter`, `2 chapters`. */
export function counted(count: number, thing: string): string {
	return `${count} ${thing}${count === 1 ? `` : `s`}`
}
