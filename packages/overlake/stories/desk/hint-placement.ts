/** A hint written out, key and word, or cut down to its key. */
type HintForm = `compact` | `full`

/**
 * How a set of hints is arranged below and to the right of the pointer.
 *
 * - `bow`: a column that begins at three o'clock and sweeps clockwise to
 *   six, each plate set a little further in than the one before. It is never
 *   more than `DEEPEST` plates deep: more hints than that make a second
 *   column beside the first, bowed the same way.
 * - `column`, `block`, `row`: a grid of one column, of a few, or of one row,
 *   read like a page.
 */
type HintShape = `block` | `bow` | `column` | `row`

export type HintLayout = {
	shape: HintShape
	form: HintForm
	/** Each plate's top left corner, measured from the pointer. Never negative. */
	plates: { x: number; y: number }[]
	/** How big each plate is. */
	size: { width: number; height: number }
	/** How far the whole arrangement reaches from the pointer. */
	width: number
	height: number
}

/** The room there is from the pointer to the right and bottom edges. */
export type HintRoom = { right: number; below: number }

/** How big a plate is in each form, in CSS pixels. */
export type HintPlates = Record<HintForm, { width: number; height: number }>

/**
 * The plates when nothing else is said. The type and the key are the action
 * rail's, the same size: a key 18 pixels tall, with two pixels between
 * one key and the next. Wide enough for a word like `duplicate`; a set of
 * shorter words can be packed closer by passing narrower plates.
 */
export const HINT_PLATE: HintPlates = {
	full: { width: 92, height: 20 },
	compact: { width: 20, height: 20 },
}

/** The space between plates. There is none: they are packed. */
const GAP = 0
/** The arrow the system draws at the pointer. Nothing goes underneath it. */
const ARROW = { width: 14, height: 20 }
/** How far out the bow begins. */
const BOW = 30
/** How many plates deep the bow may go below the pointer. */
const DEEPEST = 3

function extent(
	plates: { x: number; y: number }[],
	size: { width: number; height: number },
): { width: number; height: number } {
	return {
		width: Math.max(...plates.map((plate) => plate.x)) + size.width,
		height: Math.max(...plates.map((plate) => plate.y)) + size.height,
	}
}

function bow(count: number, form: HintForm, plate: HintPlates): HintLayout {
	const size = plate[form]
	const columns = Math.ceil(count / DEEPEST)
	const deep = Math.ceil(count / columns)
	const plates = Array.from({ length: count }, (_, index) => {
		const down = index % deep
		const turn = deep === 1 ? 0 : (down / (deep - 1)) * (Math.PI / 2)
		const y = down * (size.height + GAP)
		const bowed = Math.round(Math.cos(turn) * BOW)
		// A plate level with the arrow starts beyond it.
		const x = y < ARROW.height ? Math.max(bowed, ARROW.width) : bowed
		return { x: x + Math.floor(index / deep) * (size.width + GAP), y }
	})
	return { shape: `bow`, form, plates, size, ...extent(plates, size) }
}

function grid(
	count: number,
	form: HintForm,
	columns: number,
	clear: `beneath` | `beside`,
	plate: HintPlates,
): HintLayout {
	const size = plate[form]
	const left = clear === `beside` ? ARROW.width : 0
	const top = clear === `beneath` ? ARROW.height : 0
	const plates = Array.from({ length: count }, (_, index) => ({
		x: left + (index % columns) * (size.width + GAP),
		y: top + Math.floor(index / columns) * (size.height + GAP),
	}))
	const shape = columns === 1 ? `column` : columns >= count ? `row` : `block`
	return { shape, form, plates, size, ...extent(plates, size) }
}

/**
 * Every arrangement for `count` hints, the most wanted first. A grid deeper
 * than the bow may go comes after every grid that is not.
 */
function candidates(count: number, plate: HintPlates): HintLayout[] {
	const every = Array.from({ length: count }, (_, index) => index + 1).filter(
		(columns) => count % columns === 0,
	)
	const shallow = every.filter((columns) => count / columns <= DEEPEST)
	const deep = every.filter((columns) => count / columns > DEEPEST)
	return ([`full`, `compact`] as const).flatMap((form) => [
		bow(count, form, plate),
		...[...shallow, ...deep].flatMap((columns) => [
			grid(count, form, columns, `beside`, plate),
			grid(count, form, columns, `beneath`, plate),
		]),
	])
}

/**
 * Arrange hints at the pointer. They only ever go below it and to its right.
 * Above and to the left is what the pointer is pointing at; below and to the
 * right is where the arrow already is.
 *
 * Near an edge the hints do not turn around. They change shape instead, and
 * this returns the first shape that fits the room there is:
 *
 * 1. The bow, written out.
 * 2. A written-out grid, set beside the arrow or, failing that, beneath
 *    it: first the grids no deeper than the bow, narrowest first, and only
 *    then a taller one.
 * 3. The same again with each hint cut down to its key.
 *
 * In the last few pixels of a corner nothing fits, and this returns
 * `undefined`: `squeezeHints` is for there.
 */
export function placeHints(
	count: number,
	room: HintRoom,
	plate: HintPlates = HINT_PLATE,
): HintLayout | undefined {
	if (count < 1) return undefined
	return candidates(count, plate).find(
		(layout) => layout.width <= room.right && layout.height <= room.below,
	)
}

/**
 * For the last few pixels of an edge, where `placeHints` has nothing: the
 * keys alone, in whichever shape overruns the room least, and how far back
 * from the edge they must start to be whole. Hints still never turn around;
 * here they step back, by less than their own size.
 */
export function squeezeHints(
	count: number,
	room: HintRoom,
	plate: HintPlates = HINT_PLATE,
): { layout: HintLayout; back: { x: number; y: number } } | undefined {
	if (count < 1) return undefined
	const over = (layout: HintLayout): { x: number; y: number } => ({
		x: Math.max(0, layout.width - room.right),
		y: Math.max(0, layout.height - room.below),
	})
	const [least] = candidates(count, plate)
		.filter((layout) => layout.form === `compact`)
		.sort((a, b) => over(a).x + over(a).y - (over(b).x + over(b).y))
	return least === undefined ? undefined : { layout: least, back: over(least) }
}
