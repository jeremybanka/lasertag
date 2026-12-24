/** Sending a disc to be pressed: its plates are drawn here, and sent first. */
import { atom, getState, setState } from "atom.io"

import type { Disc, Leaf } from "../model/disc.ts"
import { FRAME, MENU_HEIGHT, menuWidth, trackNamed } from "../model/disc.ts"
import { toFrame } from "../model/frame.ts"
import type { PlateLayer, Pressing, PressOrder } from "../model/protocol.ts"
import { leavesOf } from "../model/tree.ts"
import { discSelector } from "./disc-state.ts"
import { ask, attempt, frameUrl } from "./link.ts"
import {
	GROUND,
	paintCue,
	paintLeaves,
	readyType,
	toFourColors,
} from "./paint.ts"
import { frame, stills } from "./pictures.ts"

/** How much of the disc is drawn, from 0 to 1, while it is. */
export const drawingAtom = atom<number | undefined>({
	key: `drawing`,
	default: undefined,
})

function paperOf(disc: Disc): CanvasRenderingContext2D {
	const canvas = document.createElement(`canvas`)
	canvas.width = FRAME.width
	canvas.height = FRAME.height
	const paper = canvas.getContext(`2d`, { willReadFrequently: true })
	if (paper === null) throw new Error(`this browser cannot draw the menus`)
	// The disc's pixels are not square: a wide menu is squeezed into them.
	paper.scale(FRAME.width / menuWidth(disc), FRAME.height / MENU_HEIGHT)
	return paper
}

async function sendPlate(paper: CanvasRenderingContext2D): Promise<string> {
	const picture = await new Promise<Blob | null>((done) => {
		paper.canvas.toBlob(done, `image/png`)
	})
	if (picture === null) throw new Error(`this browser cannot draw the menus`)
	return (await ask<{ id: string }>(`/api/plates`, `POST`, picture)).id
}

/**
 * A menu in layers: what stands still between one clip and the next is drawn
 * on one plate, and the server puts the clips between the plates.
 */
function layersOf(leaves: readonly Leaf[]): (Leaf | Leaf[])[] {
	const layers: (Leaf | Leaf[])[] = [[]]
	for (const leaf of leaves) {
		if (leaf.kind === `footage` && leaf.to !== undefined) {
			layers.push(leaf)
			continue
		}
		const last = layers.at(-1)
		if (Array.isArray(last)) last.push(leaf)
		else layers.push([leaf])
	}
	return layers
}

async function order(disc: Disc): Promise<PressOrder> {
	await readyType()
	const cues = disc.tracks.flatMap((track) => track.cues)
	const total = disc.menus.length + cues.length
	let done = 0
	const drew = (): void => setState(drawingAtom, ++done / total)

	const menus: Record<string, PlateLayer[]> = {}
	const pictures = stills(720)
	for (const menu of disc.menus) {
		const leaves = leavesOf(menu.items)
		// A plate is drawn once, so all that is on it has to be here first.
		await Promise.all(
			leaves.map((leaf) => {
				const footage =
					leaf.kind === `footage` && trackNamed(disc, leaf.track)?.footage
				return footage ? frame(frameUrl(footage, leaf.at, 720)) : undefined
			}),
		)
		const layers: PlateLayer[] = []
		for (const [index, layer] of layersOf(leaves).entries()) {
			if (!Array.isArray(layer)) {
				if (layer.kind !== `footage`) continue
				const { at, box, to = at, track } = layer
				layers.push({ clip: { track, at, to }, box: toFrame(disc, box) })
				continue
			}
			const paper = paperOf(disc)
			if (index === 0) {
				paper.fillStyle = GROUND
				paper.fillRect(0, 0, menuWidth(disc), MENU_HEIGHT)
			}
			paintLeaves(paper, disc, layer, pictures)
			layers.push({ plate: await sendPlate(paper) })
		}
		menus[menu.id] = layers
		drew()
	}

	const plates: Record<string, string> = {}
	const waiting = [...cues]
	const draw = async (): Promise<void> => {
		for (let cue = waiting.shift(); cue !== undefined; cue = waiting.shift()) {
			const paper = paperOf(disc)
			paintCue(paper, disc, disc.look, cue.words)
			const picture = paper.getImageData(0, 0, FRAME.width, FRAME.height)
			toFourColors(picture.data, disc.look.ground)
			paper.putImageData(picture, 0, 0)
			plates[cue.id] = await sendPlate(paper)
			drew()
		}
	}
	await Promise.all(Array.from({ length: 6 }, draw))
	return { disc, menus, cues: plates }
}

export function pressDisc(): void {
	const disc = getState(discSelector) as Disc | undefined
	if (disc === undefined || getState(drawingAtom) !== undefined) return
	setState(drawingAtom, 0)
	attempt(
		order(disc)
			.then((made) => ask<Pressing>(`/api/pressings`, `POST`, made))
			.finally(() => {
				setState(drawingAtom, undefined)
			}),
	)
}
