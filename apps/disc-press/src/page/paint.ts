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
import { MENU_HEIGHT, menuWidth, trackNamed } from "../model/disc.ts"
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
const CUE_LINE = 1.25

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

/** Draw a subtitle, in a menu's units. */
export function paintCue(
	paper: Paper,
	disc: Pick<Disc, `shape`>,
	look: CueLook,
	words: string,
): void {
	const width = menuWidth(disc)
	paper.font = `600 ${look.size}px ${TYPEFACE}, sans-serif`
	paper.textAlign = look.align
	paper.textBaseline = `alphabetic`
	const measure = (text: string): number => paper.measureText(text).width
	const lines = linesOf(words, width - 2 * CUE_SIDE, measure)
	const x =
		look.align === `left`
			? CUE_SIDE
			: look.align === `right`
				? width - CUE_SIDE
				: width / 2
	const line = look.size * CUE_LINE
	for (const [index, text] of lines.entries()) {
		const top = look.y + index * line
		const base = top + line * 0.76
		if (look.ground === `plate`) {
			const long = measure(text)
			const left =
				look.align === `left`
					? x
					: look.align === `right`
						? x - long
						: x - long / 2
			const air = look.size * 0.3
			paper.fillStyle = `rgb(0 0 0 / 0.6)`
			paper.fillRect(left - air, top, long + 2 * air, line)
		} else {
			paper.strokeStyle = `#000`
			paper.lineWidth = look.size * 0.18
			paper.lineJoin = `round`
			paper.strokeText(text, x, base)
		}
		paper.fillStyle = `#fff`
		paper.fillText(text, x, base)
	}
}

/**
 * Bring a subtitle to the four colors that a disc has: clear, white, a gray to
 * soften the letters' edges, and black, or the plate behind them.
 */
export function toFourColors(
	pixels: Uint8ClampedArray,
	ground: CueLook[`ground`],
): void {
	const [behind, solid] = ground === `plate` ? [153, 77] : [255, 110]
	for (let at = 0; at < pixels.length; at += 4) {
		const light = pixels[at]!
		const cover = pixels[at + 3]!
		const [tone, alpha] =
			cover < solid
				? [0, 0]
				: light > 170
					? [255, 255]
					: light > 80
						? [128, 255]
						: [0, behind]
		pixels[at] = pixels[at + 1] = pixels[at + 2] = tone
		pixels[at + 3] = alpha
	}
}
