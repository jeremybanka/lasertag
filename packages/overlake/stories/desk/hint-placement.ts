/** A hint written out, key and word, or cut down to its key. */
export type HintForm = `compact` | `full`

/**
 * How a set of hints is arranged below and to the right of the pointer.
 *
 * - `bow`: one column that begins at three o'clock and sweeps clockwise to
 *   six, each plate set a little further in than the one before.
 * - `column`, `block`, `row`: a grid of one column, of a few, or of one row,
 *   read like a page.
 */
type HintShape = `block` | `bow` | `column` | `row`

export type HintLayout = {
	shape: HintShape
	form: HintForm
	/** Each plate's top left corner, measured from the pointer. Never negative. */
	plates: { x: number; y: number }[]
	/** How far the whole arrangement reaches from the pointer. */
	width: number
	height: number
}

/** The room there is from the pointer to the right and bottom edges. */
export type HintRoom = { right: number; below: number }

/** How big a plate is in each form, in CSS pixels. */
export const HINT_PLATE: Record<HintForm, { width: number; height: number }> = {
	full: { width: 128, height: 32 },
	compact: { width: 32, height: 32 },
}

/** The space between plates. */
const GAP = 2
/** The arrow the system draws at the pointer. Nothing goes underneath it. */
const ARROW = { width: 14, height: 20 }
/** How far out the bow begins. */
const BOW = 56

function extent(
	plates: { x: number; y: number }[],
	size: { width: number; height: number },
): { width: number; height: number } {
	return {
		width: Math.max(...plates.map((plate) => plate.x)) + size.width,
		height: Math.max(...plates.map((plate) => plate.y)) + size.height,
	}
}

function bow(count: number, form: HintForm): HintLayout {
	const size = HINT_PLATE[form]
	const plates = Array.from({ length: count }, (_, index) => {
		const turn = count === 1 ? 0 : (index / (count - 1)) * (Math.PI / 2)
		const y = index * (size.height + GAP)
		const x = Math.round(Math.cos(turn) * BOW)
		// A plate level with the arrow starts beyond it.
		return { x: y < ARROW.height ? Math.max(x, ARROW.width) : x, y }
	})
	return { shape: `bow`, form, plates, ...extent(plates, size) }
}

function grid(
	count: number,
	form: HintForm,
	columns: number,
	clear: `beneath` | `beside`,
): HintLayout {
	const size = HINT_PLATE[form]
	const left = clear === `beside` ? ARROW.width : 0
	const top = clear === `beneath` ? ARROW.height : 0
	const plates = Array.from({ length: count }, (_, index) => ({
		x: left + (index % columns) * (size.width + GAP),
		y: top + Math.floor(index / columns) * (size.height + GAP),
	}))
	const shape = columns === 1 ? `column` : columns >= count ? `row` : `block`
	return { shape, form, plates, ...extent(plates, size) }
}

/** Every arrangement for `count` hints, the most wanted first. */
function candidates(count: number): HintLayout[] {
	const widths = Array.from({ length: count }, (_, index) => index + 1).filter(
		(columns) => count % columns === 0,
	)
	return ([`full`, `compact`] as const).flatMap((form) => [
		bow(count, form),
		...widths.flatMap((columns) => [
			grid(count, form, columns, `beside`),
			grid(count, form, columns, `beneath`),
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
 * 2. A written-out grid, from a single column to a single row, set beside
 *    the arrow or, failing that, beneath it.
 * 3. The same again with each hint cut down to its key.
 *
 * In the last few pixels of a corner nothing fits, and this returns
 * `undefined`. The hints then belong on the row instead of at the pointer.
 */
export function placeHints(
	count: number,
	room: HintRoom,
): HintLayout | undefined {
	if (count < 1) return undefined
	return candidates(count).find(
		(layout) => layout.width <= room.right && layout.height <= room.below,
	)
}
