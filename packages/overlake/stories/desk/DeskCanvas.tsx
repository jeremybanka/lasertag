import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import {
	canvasGridAtom,
	canvasHintAtom,
	canvasHintsAtom,
	canvasMarksAtom,
	closeCanvasHint,
	eraseCanvas,
	markCanvas,
	redoCanvas,
	resetCanvas,
	toggleCanvasGrid,
	undoCanvas,
} from "./canvas-state.ts"
import type { DeskCommand } from "./desk-state.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./DeskCanvas.module.css"
import type { HintPlates } from "./hint-placement.ts"
import { HINT_PLATE, placeHints } from "./hint-placement.ts"
import { KeyFan } from "./KeyFan.tsx"

/** How long the pointer rests on the sheet before its hints spring out. */
const DWELL = 650
/** How far the pointer may stray from open hints before they close. */
const LEASH = 28
/** How close hints may come to the edge of the sheet. */
const EDGE = 6
/** The sheet's words are short, so its hints are packed closer side to side. */
const PLATE: HintPlates = {
	full: { width: 72, height: HINT_PLATE.full.height },
	compact: HINT_PLATE.compact,
}

/** The keys worth knowing before any other, and what each is for. */
const LEGEND: [keys: string, use: string][] = [
	[`f r t`, `set down`],
	[`x`, `take up`],
	[`g`, `grid`],
	[`z`, `undo`],
	[`shift z`, `redo`],
	[`right-click`, `ask`],
]

/**
 * A sheet to draw on: one target as big as the window. It is the one place
 * on the desk where hints spring from the pointer.
 *
 * A row is a small thing, and what can be done to it hangs off the row. A
 * sheet is something the attention is inside of: there is no edge near
 * enough to hang anything from, and the pointer is the only thing that says
 * which part of it is meant. So the keys act where the pointer is, and the
 * hints for them come out there, below it and to its right, when it rests
 * or on a right-click. `?` turns them off and on.
 *
 * What a key does is said by the mark it leaves, where it leaves it.
 *
 * Undo and redo are about the whole sheet, not the point under the pointer,
 * so they are not among the hints there: their keys are along the bottom.
 */
export function DeskCanvas(props: { start?: `hints` }): SpaElement {
	const getMarks = useGetter(canvasMarksAtom)
	const getGrid = useGetter(canvasGridAtom)
	const getHints = useGetter(canvasHintsAtom)
	const getHint = useGetter(canvasHintAtom)
	let canvas: HTMLElement | null = null
	let sheet: HTMLElement | null = null
	let dwell: ReturnType<typeof setTimeout> | undefined
	/** Where the pointer is, measured from the sheet's corner. */
	const pointer = { x: 0, y: 0 }

	/** Where a key acts: where its hints were asked for, or else at the pointer. */
	const here = (): { x: number; y: number } => {
		const hint = getState(canvasHintAtom)
		return hint.open ? { x: hint.x, y: hint.y } : pointer
	}
	const commands: DeskCommand[] = [
		{
			key: `f`,
			label: `flag`,
			run: () => markCanvas(`flag`, here().x, here().y),
		},
		{
			key: `r`,
			label: `stop`,
			run: () => markCanvas(`stop`, here().x, here().y),
		},
		{
			key: `t`,
			label: `note`,
			run: () => markCanvas(`note`, here().x, here().y),
		},
		{ key: `x`, label: `take up`, run: () => eraseCanvas(here().x, here().y) },
		{ key: `g`, label: `grid`, run: toggleCanvasGrid },
	].map((command) => ({
		...command,
		run: () => {
			command.run()
			closeCanvasHint()
		},
	}))

	/** Spring the hints from a point on the sheet, in whatever shape fits. */
	const spring = (x: number, y: number): void => {
		if (sheet === null) return
		const layout = placeHints(
			commands.length,
			{
				right: sheet.clientWidth - x - EDGE,
				below: sheet.clientHeight - y - EDGE,
			},
			PLATE,
		)
		if (layout !== undefined) {
			setState(canvasHintAtom, { open: true, x, y, layout })
		}
	}

	onMount(() => {
		resetCanvas()
		canvas?.focus({ preventScroll: true })
		if (props.start === `hints`) {
			pointer.x = 520
			pointer.y = 330
			requestAnimationFrame(() => {
				spring(pointer.x, pointer.y)
			})
		}
	})
	onCleanup(() => {
		clearTimeout(dwell)
	})

	return (
		<desk-canvas
			class={css.class}
			tabIndex={0}
			aria-label="Map"
			data-hints={getHints() ? `on` : `off`}
			ref={(element) => {
				canvas = element
			}}
			onPointerMove={(event) => {
				if (sheet === null) return
				if (event.movementX === 0 && event.movementY === 0) return
				clearTimeout(dwell)
				const box = sheet.getBoundingClientRect()
				pointer.x = Math.round(event.clientX - box.left)
				pointer.y = Math.round(event.clientY - box.top)
				const hint = getState(canvasHintAtom)
				if (hint.open && hint.layout) {
					// Open, the hints hold until the pointer leaves the box they fill.
					const x = pointer.x - hint.x
					const y = pointer.y - hint.y
					if (
						x > -LEASH &&
						y > -LEASH &&
						x < hint.layout.width + LEASH &&
						y < hint.layout.height + LEASH
					) {
						return
					}
					closeCanvasHint()
				}
				const onSheet =
					event.target instanceof Element && sheet.contains(event.target)
				if (!onSheet || !getState(canvasHintsAtom)) return
				const { x, y } = pointer
				dwell = setTimeout(() => {
					spring(x, y)
				}, DWELL)
			}}
			onPointerLeave={() => {
				clearTimeout(dwell)
			}}
			onClick={() => {
				clearTimeout(dwell)
				closeCanvasHint()
			}}
			onContextMenu={(event) => {
				// The hints are the menu: there is not another one behind them.
				event.preventDefault()
				const onHints =
					event.target instanceof Element &&
					event.target.closest(`key-fan`) !== null
				if (onHints || sheet === null) return
				clearTimeout(dwell)
				const box = sheet.getBoundingClientRect()
				spring(
					Math.round(event.clientX - box.left),
					Math.round(event.clientY - box.top),
				)
			}}
			onKeyDown={(event) => {
				if (event.ctrlKey || event.metaKey || event.altKey) return
				const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
				const command = commands.find((each) => each.key === key)
				clearTimeout(dwell)
				if (key === `?`) {
					setState(canvasHintsAtom, (on) => !on)
					closeCanvasHint()
				} else if (key === `Escape`) {
					closeCanvasHint()
				} else if (key === `z`) {
					if (event.shiftKey) redoCanvas()
					else undoCanvas()
					closeCanvasHint()
				} else if (command !== undefined) {
					command.run()
				} else {
					return
				}
				event.preventDefault()
			}}
		>
			<header>
				<small>Map</small>
			</header>
			<canvas-sheet
				data-grid={getGrid() ? `` : undefined}
				ref={(element) => {
					sheet = element
				}}
			>
				{getMarks().map((mark) => (
					<canvas-mark
						key={mark.id}
						data-kind={mark.kind}
						style={{ left: `${mark.x}px`, top: `${mark.y}px` }}
					>
						<b />
						<span>{mark.kind}</span>
					</canvas-mark>
				))}
				<KeyFan
					open={getHint().open}
					x={getHint().x}
					y={getHint().y}
					layout={getHint().layout}
					commands={commands}
					label="Do here"
				/>
			</canvas-sheet>
			<footer>
				<SkyWindow />
				{LEGEND.map(([keys, use]) => (
					<span key={keys}>
						<kbd>{keys}</kbd>
						{use}
					</span>
				))}
				<span>
					<kbd>?</kbd>
					{getHints() ? `hints` : `hints off`}
				</span>
			</footer>
		</desk-canvas>
	)
}
