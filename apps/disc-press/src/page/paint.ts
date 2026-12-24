/**
 * Drawing a menu. The canvas it is made on, the player, the small pictures in
 * the lists, and the plates that are pressed onto the disc are all drawn by
 * this. What is on the television is what was on the page.
 */
import type {
	CueLook,
	Disc,
	FootageItem,
	Item,
	Leaf,
	Tone,
	Words,
} from "../model/disc.ts"
import {
	cueLine,
	cueTop,
	FRAME,
	MENU_HEIGHT,
	menuWidth,
	trackNamed,
} from "../model/disc.ts"
import { highlightBoxes, highlightCover } from "../model/highlight.ts"
import { boxOf, leavesOf } from "../model/tree.ts"

/** The typeface that menus are set in: overlake's own. */
const TYPEFACE = `Segnavia`
const WEIGHTS: Readonly<Record<Words[`weight`], number>> = {
	light: 200,
	regular: 400,
	bold: 700,
}
const WORDS_LINE = 1.15

/** What is behind everything on a menu, and the two plain tones. */
export const GROUND = `#0b0b0d`
const TONES = { light: `#f4f1ea`, dark: `#0b0b0d` } as const

export function toneOf(disc: Disc, tone: Tone): string {
	return tone === `accent` ? disc.highlight.color : TONES[tone]
}

export function fontOf(weight: Words[`weight`], size: number): string {
	return `${WEIGHTS[weight]} ${size}px ${TYPEFACE}, sans-serif`
}

/** Have every weight ready, since a canvas draws with what there is. */
export async function readyType(): Promise<void> {
	await Promise.all(
		[...Object.values(WEIGHTS), 600].map((weight) =>
			document.fonts.load(`${weight} 40px ${TYPEFACE}`),
		),
	)
}

type Paper = CanvasRenderingContext2D

/** Where a piece of footage is to be had: a picture, or a video that is on. */
export type Pictures = (
	item: FootageItem,
	footage: string,
) => Picture | undefined
export type Picture = {
	source: CanvasImageSource
	width: number
	height: number
}

/**
 * Break words into lines no wider than their box.
 *
 * @internal
 */
export function linesOf(
	words: string,
	width: number,
	measure: (text: string) => number,
): string[] {
	return words.split(`\n`).flatMap((line) => {
		const lines: string[] = []
		let now = ``
		for (const word of line.split(` `)) {
			const longer = now === `` ? word : `${now} ${word}`
			if (now !== `` && measure(longer) > width) {
				lines.push(now)
				now = word
			} else now = longer
		}
		return [...lines, now]
	})
}

function paintWords(paper: Paper, disc: Disc, item: Words): void {
	const { align, box, size, tone, weight, words } = item
	paper.font = fontOf(weight, size)
	paper.fillStyle = toneOf(disc, tone)
	paper.textAlign = align
	paper.textBaseline = `alphabetic`
	const lines = linesOf(
		words,
		box.width,
		(text) => paper.measureText(text).width,
	)
	const x =
		align === `left`
			? box.x
			: align === `right`
				? box.x + box.width
				: box.x + box.width / 2
	const line = size * WORDS_LINE
	const { fontBoundingBoxAscent: up, fontBoundingBoxDescent: down } =
		paper.measureText(`x`)
	// Each line stands in its height as a browser sets it, so that writing over
	// the words does not move them.
	const base = (line - up - down) / 2 + up
	const top = box.y + (box.height - line * lines.length) / 2
	for (const [index, text] of lines.entries())
		paper.fillText(text, x, top + index * line + base)
}

/** Fill a box with the middle of a picture, as much as goes in its shape. */
function paintCover(
	paper: Paper,
	{ height, source, width }: Picture,
	box: Leaf[`box`],
): void {
	const scale = Math.max(box.width / width, box.height / height)
	const across = box.width / scale
	const down = box.height / scale
	paper.drawImage(
		source,
		(width - across) / 2,
		(height - down) / 2,
		across,
		down,
		box.x,
		box.y,
		box.width,
		box.height,
	)
}

/** Draw things in a menu's units: scale the paper first. */
export function paintLeaves(
	paper: Paper,
	disc: Disc,
	leaves: readonly Leaf[],
	pictures: Pictures,
	/** What is not drawn, because it is being written. */
	except?: string,
): void {
	for (const leaf of leaves) {
		if (leaf.id === except) continue
		if (leaf.kind === `words`) paintWords(paper, disc, leaf)
		else if (leaf.kind === `block`) {
			paper.globalAlpha = leaf.cover / 100
			paper.fillStyle = toneOf(disc, leaf.tone)
			paper.fillRect(leaf.box.x, leaf.box.y, leaf.box.width, leaf.box.height)
			paper.globalAlpha = 1
		} else {
			const footage = trackNamed(disc, leaf.track)?.footage
			const picture = footage && pictures(leaf, footage)
			if (picture) paintCover(paper, picture, leaf.box)
			else {
				// Not here yet: where it will be, and no more than that.
				paper.fillStyle = `rgb(244 241 234 / 0.12)`
				paper.fillRect(leaf.box.x, leaf.box.y, leaf.box.width, leaf.box.height)
			}
		}
	}
}

/** Draw a whole menu, to fill the paper. */
export function paintMenu(
	paper: Paper,
	disc: Disc,
	items: readonly Item[],
	pictures: Pictures,
	options: { except?: string | undefined; lit?: Item | undefined } = {},
): void {
	const { height, width } = paper.canvas
	paper.setTransform(width / menuWidth(disc), 0, 0, height / MENU_HEIGHT, 0, 0)
	paper.fillStyle = GROUND
	paper.fillRect(0, 0, menuWidth(disc), MENU_HEIGHT)
	paintLeaves(paper, disc, leavesOf(items), pictures, options.except)
	if (options.lit === undefined) return
	const { color, look } = disc.highlight
	paper.globalAlpha = highlightCover(look)
	paper.fillStyle = color
	for (const box of highlightBoxes(look, boxOf(options.lit)))
		paper.fillRect(box.x, box.y, box.width, box.height)
	paper.globalAlpha = 1
}

/** How far in from the sides subtitles are kept. */
const CUE_SIDE = 80

/** The letters of a subtitle, or what is behind them, by themselves. */
type Sheet = `cast` | `ground` | `letters`
const sheets = new Map<Sheet, Paper>()

/** A clear sheet of a menu's size, used again for each subtitle. */
function sheetOf(name: Sheet, width: number): Paper {
	let paper = sheets.get(name)
	if (paper === undefined) {
		paper = newPaper(width, MENU_HEIGHT)
		sheets.set(name, paper)
	}
	// To set its size clears it, and all that was set on it.
	paper.canvas.width = width
	return paper
}

function newPaper(width: number, height: number): Paper {
	const canvas = document.createElement(`canvas`)
	canvas.width = width
	canvas.height = height
	const paper = canvas.getContext(`2d`, { willReadFrequently: true })
	if (paper === null) throw new Error(`this browser cannot draw subtitles`)
	return paper
}

/** A sheet in the disc's own pixels, of which only the cover is of use. */
function pixelsOf(sheet: Paper): Uint8ClampedArray {
	const small = newPaper(FRAME.width, FRAME.height)
	small.imageSmoothingQuality = `high`
	small.drawImage(sheet.canvas, 0, 0, FRAME.width, FRAME.height)
	return small.getImageData(0, 0, FRAME.width, FRAME.height).data
}

/**
 * A subtitle as the disc has it: in the disc's pixels, and its four colors.
 * The page shows this same picture, so that it promises no more than that.
 */
export function drawCue(
	disc: Pick<Disc, `shape`>,
	look: CueLook,
	words: string,
): HTMLCanvasElement {
	const width = menuWidth(disc)
	const letters = sheetOf(`letters`, width)
	const ground = sheetOf(`ground`, width)
	for (const paper of [letters, ground]) {
		paper.font = `600 ${look.size}px ${TYPEFACE}, sans-serif`
		paper.textAlign = look.align
		paper.textBaseline = `alphabetic`
	}
	const measure = (text: string): number => letters.measureText(text).width
	const x =
		look.align === `left`
			? CUE_SIDE
			: look.align === `right`
				? width - CUE_SIDE
				: width / 2
	const line = cueLine(look)
	const { shadow } = look
	const lines = linesOf(words, width - 2 * CUE_SIDE, measure)
	const first = cueTop(look, lines.length)
	for (const [index, text] of lines.entries()) {
		const top = first + index * line
		const base = top + line * 0.76
		letters.fillText(text, x, base)
		if (look.ground === `plate`) {
			const long = measure(text)
			const left =
				look.align === `left`
					? x
					: look.align === `right`
						? x - long
						: x - long / 2
			const air = look.size * 0.3
			ground.fillRect(left - air, top, long + 2 * air, line)
			continue
		}
		if (shadow.spread > 0) {
			ground.lineWidth = shadow.spread * 2
			ground.lineJoin = `round`
			ground.strokeText(text, x, base)
		}
		ground.fillText(text, x, base)
	}
	let behind = ground
	if (look.ground === `shadow`) {
		// Only the shadow is wanted, so what casts it is off the sheet.
		behind = sheetOf(`cast`, width)
		behind.shadowColor = `#000`
		behind.shadowBlur = shadow.blur
		behind.shadowOffsetX = shadow.x + width * 2
		behind.shadowOffsetY = shadow.y
		behind.drawImage(ground.canvas, -width * 2, 0)
	}
	const drawn = newPaper(FRAME.width, FRAME.height)
	const picture = drawn.createImageData(FRAME.width, FRAME.height)
	picture.data.set(
		toFourColors(
			pixelsOf(letters),
			pixelsOf(behind),
			look.ground === `plate` ? PLATE : shadow,
			FRAME.width,
		),
	)
	drawn.putImageData(picture, 0, 0)
	return drawn.canvas
}

/** What is behind the letters when it is a plate. */
const PLATE = { blur: 0, color: `#000000`, cover: 60 } as const

/**
 * How far each pixel of a square of four by four is from being filled. Those
 * of a row that are filled are always next to each other: a disc writes a row
 * as runs of one color, and there is room for one run to every two pixels.
 */
const DITHER = [0, 2, 1, 3].flatMap((row, y) =>
	[1, 0, 2, 3].map(
		(_, x, ranks) => (ranks[(x + (y % 2) * 2) % 4]! * 4 + row + 0.5) / 16,
	),
)

/** The most bits that a row can be. */
const ROW_BITS = 1440

/** How many bits a disc needs for a row, where a longer run needs more. */
function rowBits(row: Uint8Array): number {
	let bits = 0
	for (let at = 0; at < row.length;) {
		const from = at
		while (at < row.length && at - from < 255 && row[at] === row[from]) at++
		const run = at - from
		bits += run < 4 ? 4 : run < 16 ? 8 : run < 64 ? 12 : 16
	}
	return bits
}

/**
 * Bring a subtitle to the four colors that a disc has, of which clear is one
 * and white is another. What the last two are is chosen to suit its ground. A
 * hard one has its color, and a mix of it and white to soften the letters'
 * edges. A soft one has its color whole and at half strength, and every step
 * between is a pattern of those. A disc has 16 strengths of a color.
 *
 * @internal
 */
export function toFourColors(
	letters: Uint8ClampedArray,
	behind: Uint8ClampedArray,
	ground: { blur: number; color: string; cover: number },
	width: number,
): Uint8ClampedArray {
	const color = [1, 3, 5].map((at) =>
		parseInt(ground.color.slice(at, at + 2), 16),
	)
	const strength = (share: number): number =>
		Math.round((ground.cover / 100) * share * 15) * 17
	const soft = ground.blur > 0
	const palette = [
		[0, 0, 0, 0],
		soft
			? [...color, strength(0.5)]
			: [...color.map((each) => (each + 255) >> 1), 255],
		[...color, strength(1)],
		[255, 255, 255, 255],
	].map((tone) => (tone[3] === 0 ? [0, 0, 0, 0] : tone))

	const toneAt = (at: number, dither: number): number => {
		const letter = letters[at + 3]! / 255
		const cover = behind[at + 3]! / 255
		if (soft) return letter > 0.5 ? 3 : Math.floor(cover * 2 + dither)
		return letter > 0.66 ? 3 : letter > 0.3 ? 1 : cover > 0.43 ? 2 : 0
	}
	const drawn = new Uint8ClampedArray(letters.length)
	const row = new Uint8Array(width)
	for (let from = 0, y = 0; from < letters.length; from += width * 4, y++) {
		for (let x = 0; x < width; x++)
			row[x] = toneAt(from + x * 4, DITHER[(y % 4) * 4 + (x % 4)]!)
		// A row with too much in it has plain steps, and no pattern.
		if (rowBits(row) > ROW_BITS)
			for (let x = 0; x < width; x++) row[x] = toneAt(from + x * 4, 0.5)
		for (let x = 0; x < width; x++) drawn.set(palette[row[x]!]!, from + x * 4)
	}
	return drawn
}
