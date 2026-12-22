import { atom, getState, resetState, setState } from "atom.io"

import type { HintLayout } from "../../src/desk/hint-placement.ts"

/** Something set down on the sheet, at a point measured from its corner. */
export type CanvasMark = {
	id: number
	kind: `flag` | `note` | `stop`
	x: number
	y: number
}

const MARKS: CanvasMark[] = [
	{ id: 1, kind: `stop`, x: 210, y: 180 },
	{ id: 2, kind: `stop`, x: 420, y: 250 },
	{ id: 3, kind: `stop`, x: 660, y: 240 },
	{ id: 4, kind: `flag`, x: 700, y: 430 },
	{ id: 5, kind: `stop`, x: 930, y: 380 },
	{ id: 6, kind: `note`, x: 1010, y: 560 },
]

export const canvasMarksAtom = atom<CanvasMark[]>({
	key: `deskCanvasMarks`,
	default: MARKS,
})

/** Whether the sheet shows its grid. */
export const canvasGridAtom = atom<boolean>({
	key: `deskCanvasGrid`,
	default: true,
})

/** Whether the sheet offers hints unasked. `?` turns them on and off. */
export const canvasHintsAtom = atom<boolean>({
	key: `deskCanvasHints`,
	default: true,
})

/**
 * The hints sprung from the pointer: where they start, how they are laid
 * out, and the point they were asked at, which is where their keys act. The
 * two points differ only in the last pixels of an edge, where the hints
 * step back to fit.
 */
export type CanvasHint = {
	open: boolean
	x: number
	y: number
	at: { x: number; y: number }
	layout: HintLayout | undefined
}

export const canvasHintAtom = atom<CanvasHint>({
	key: `deskCanvasHint`,
	default: { open: false, x: 0, y: 0, at: { x: 0, y: 0 }, layout: undefined },
})

type Snapshot = { marks: readonly CanvasMark[]; grid: boolean }
const history: Snapshot[] = []
/** What was undone, latest last, until something new is done. */
const undone: Snapshot[] = []
let made = MARKS.length

function snapshot(): Snapshot {
	return { marks: getState(canvasMarksAtom), grid: getState(canvasGridAtom) }
}

function restore(to: Snapshot): void {
	setState(canvasMarksAtom, [...to.marks])
	setState(canvasGridAtom, to.grid)
}

function remember(): void {
	history.push(snapshot())
	if (history.length > 50) history.shift()
	undone.length = 0
}

export function closeCanvasHint(): void {
	setState(canvasHintAtom, (hint): CanvasHint =>
		hint.open ? { ...hint, open: false } : hint,
	)
}

/** Set a mark down at a point. */
export function markCanvas(
	kind: CanvasMark[`kind`],
	x: number,
	y: number,
): void {
	remember()
	setState(canvasMarksAtom, (marks) => [...marks, { id: ++made, kind, x, y }])
}

/** How near a point a mark must be to be the one that is meant. */
const NEAR = 48

/** Take up the mark nearest a point, if one is near. */
export function eraseCanvas(x: number, y: number): void {
	const marks = getState(canvasMarksAtom)
	let nearest: CanvasMark | undefined
	let least = NEAR
	for (const mark of marks) {
		const far = Math.hypot(mark.x - x, mark.y - y)
		if (far <= least) {
			nearest = mark
			least = far
		}
	}
	if (nearest === undefined) return
	const gone = nearest.id
	remember()
	setState(
		canvasMarksAtom,
		marks.filter((mark) => mark.id !== gone),
	)
}

export function toggleCanvasGrid(): void {
	remember()
	setState(canvasGridAtom, (grid) => !grid)
}

export function undoCanvas(): void {
	const before = history.pop()
	if (before === undefined) return
	undone.push(snapshot())
	restore(before)
}

export function redoCanvas(): void {
	const after = undone.pop()
	if (after === undefined) return
	history.push(snapshot())
	restore(after)
}

/** The farthest of the first marks, and the room its name takes past it. */
const FARTHEST = { x: 1010, y: 560 }
const NAME_ROOM = { x: 60, y: 20 }

/**
 * Bring the first marks onto a sheet too small for them as drawn, each as
 * far along it as it was, with room for the last one's name. Returns how
 * much closer they were drawn across, 1 when they were left alone.
 */
export function fitCanvas(width: number, height: number): number {
	const across = Math.min(1, (width - NAME_ROOM.x) / FARTHEST.x)
	const down = Math.min(1, (height - NAME_ROOM.y) / FARTHEST.y)
	if (across < 1 || down < 1) {
		setState(
			canvasMarksAtom,
			MARKS.map((mark) => ({
				...mark,
				x: Math.round(mark.x * across),
				y: Math.round(mark.y * down),
			})),
		)
	}
	return across
}

/** Put the sheet back as it began. */
export function resetCanvas(): void {
	history.length = 0
	undone.length = 0
	made = MARKS.length
	resetState(canvasMarksAtom)
	resetState(canvasGridAtom)
	resetState(canvasHintsAtom)
	resetState(canvasHintAtom)
}
