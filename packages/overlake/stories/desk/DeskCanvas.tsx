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
	fitCanvas,
	markCanvas,
	redoCanvas,
	resetCanvas,
	toggleCanvasGrid,
	undoCanvas,
} from "./canvas-state.ts"
import { commandFor } from "../../src/foundations/index.ts"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import type { Command } from "../../src/foundations/index.ts"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./DeskCanvas.module.css"
import type { HintPlates } from "../../src/desk/hint-placement.ts"
import {
	HINT_PLATE,
	placeHints,
	squeezeHints,
} from "../../src/desk/hint-placement.ts"
import { KeyFan } from "../../src/desk/KeyFan.tsx"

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

/** On a phone a hint is a word to touch, and is never cut down to a key. */
const TOUCH_PLATE: HintPlates = {
	full: { width: 88, height: 48 },
	compact: { width: 88, height: 48 },
}
/** Where there are no keys, as the stylesheets have it. */
const KEYLESS = `(pointer: coarse), (width < 41rem)`

/** How far a mark's name reaches from its point: right, and up or down. */
const NAME = { reach: 60, rise: 10 }

/**
 * The keys worth knowing before any other, and what each is for. One with an
 * `act` is a button for it; the rest act where the pointer is, which cannot
 * be there and on the button too.
 */
const LEGEND: [keys: string, use: string, act?: () => void][] = [
	[`f r t`, `set down`],
	[`x`, `take up`],
	[`g`, `grid`, toggleCanvasGrid],
	[`z`, `undo`, undoCanvas],
	[`shift z`, `redo`, redoCanvas],
	[`right-click`, `ask`],
]

/** What a phone has in place of the keys: the same things, to touch. */
const ACTS: [label: string, act: () => void][] = [
	[`grid`, toggleCanvasGrid],
	[`undo`, undoCanvas],
	[`redo`, redoCanvas],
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
 * or on a right-click, or on Tab, which asks for hints everywhere on the
 * desk. `?` turns them off and on. In the last pixels of the right or the
 * bottom edge, where nothing would fit, they are cut down to their keys and
 * step back just far enough to be whole. A mark whose name would be under
 * them says it on its other side instead.
 *
 * What a key does is said by the mark it leaves, where it leaves it.
 *
 * Undo and redo are about the whole sheet, not the point under the pointer,
 * so they are not among the hints there: their keys are along the bottom.
 *
 * On a phone a touch asks for the hints, which are words with no keys, and
 * what is along the bottom is buttons.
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
		return hint.open ? hint.at : pointer
	}
	/** Whatever a key does, the hints it was found by have done their work. */
	const closing = (command: Command): Command => ({
		...command,
		run: () => {
			command.run()
			closeCanvasHint()
		},
	})
	const commands: Command[] = [
		{
			id: `flag`,
			label: `flag`,
			keys: [`f`],
			run: () => markCanvas(`flag`, here().x, here().y),
		},
		{
			id: `stop`,
			label: `stop`,
			keys: [`r`],
			run: () => markCanvas(`stop`, here().x, here().y),
		},
		{
			id: `note`,
			label: `note`,
			keys: [`t`],
			run: () => markCanvas(`note`, here().x, here().y),
		},
		{
			id: `take up`,
			label: `take up`,
			role: `remove` as const,
			run: () => eraseCanvas(here().x, here().y),
		},
		{ id: `grid`, label: `grid`, keys: [`g`], run: toggleCanvasGrid },
	].map(closing)
	/** Those with a key, but no hint at the pointer: they are not of a place. */
	const keyed: Command[] = [
		...commands,
		closing({ id: `undo`, label: `undo`, role: `undo`, run: undoCanvas }),
		closing({ id: `redo`, label: `redo`, role: `redo`, run: redoCanvas }),
	]

	/** Spring the hints from a point on the sheet, in whatever shape fits. */
	const spring = (x: number, y: number): void => {
		if (sheet === null) return
		const room = {
			right: sheet.clientWidth - x - EDGE,
			below: sheet.clientHeight - y - EDGE,
		}
		const at = { x, y }
		const plate = matchMedia(KEYLESS).matches ? TOUCH_PLATE : PLATE
		const layout = placeHints(commands.length, room, plate)
		if (layout !== undefined) {
			setState(canvasHintAtom, { open: true, x, y, at, layout })
			return
		}
		const squeezed = squeezeHints(commands.length, room, plate)
		if (squeezed === undefined) return
		setState(canvasHintAtom, {
			open: true,
			x: Math.max(0, x - squeezed.back.x),
			y: Math.max(0, y - squeezed.back.y),
			at,
			layout: squeezed.layout,
		})
	}
	/** Whether the hints that are out lie over a mark's name. */
	const under = (mark: { x: number; y: number }): boolean => {
		const hint = getHint()
		if (!hint.open || hint.layout === undefined) return false
		return (
			mark.x + NAME.reach > hint.x &&
			mark.x < hint.x + hint.layout.width &&
			mark.y + NAME.rise > hint.y &&
			mark.y - NAME.rise < hint.y + hint.layout.height
		)
	}

	onMount(() => {
		resetCanvas()
		const across =
			sheet === null ? 1 : fitCanvas(sheet.clientWidth, sheet.clientHeight)
		canvas?.focus({ preventScroll: true })
		if (props.start === `hints`) {
			pointer.x = Math.round(520 * across)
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
			onClick={(event) => {
				clearTimeout(dwell)
				const open = getState(canvasHintAtom).open
				closeCanvasHint()
				// A finger asks with a touch: it has no rest, and no other button.
				const touched =
					event instanceof PointerEvent && event.pointerType === `touch`
				const onSheet =
					event.target instanceof Element && sheet?.contains(event.target)
				if (sheet === null || open || !touched || !onSheet) return
				const box = sheet.getBoundingClientRect()
				spring(
					Math.round(event.clientX - box.left),
					Math.round(event.clientY - box.top),
				)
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
				const command = commandFor(event, keyed)
				clearTimeout(dwell)
				if (key === `?`) {
					setState(canvasHintsAtom, (on) => !on)
					closeCanvasHint()
				} else if (key === `Escape`) {
					closeCanvasHint()
				} else if (key === `Tab`) {
					// Asked for, the hints come at once, where the pointer is.
					if (getState(canvasHintAtom).open) closeCanvasHint()
					else spring(pointer.x, pointer.y)
				} else if (command !== undefined) {
					command.run()
				} else {
					return
				}
				event.preventDefault()
			}}
		>
			<NoiseGrain />
			<header>
				<small>Map</small>
			</header>
			<canvas-sheet
				data-grid={getGrid() ? `` : undefined}
				ref={(element) => {
					sheet = element
				}}
			>
				<NoiseGrain />
				{getMarks().map((mark) => (
					<canvas-mark
						key={mark.id}
						data-kind={mark.kind}
						data-under={under(mark) ? `` : undefined}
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
				{/* The key that explains the rest comes first: a narrow bar keeps it. */}
				<canvas-keys>
					<span>
						<button
							type="button"
							tabIndex={-1}
							onClick={() => {
								setState(canvasHintsAtom, (on) => !on)
								closeCanvasHint()
							}}
						>
							<kbd>?</kbd>
							{getHints() ? `hints` : `hints off`}
						</button>
					</span>
					{LEGEND.map(([keys, use, act]) => (
						<span key={keys}>
							{act === undefined ? (
								<>
									<kbd>{keys}</kbd>
									{use}
								</>
							) : (
								<button type="button" tabIndex={-1} onClick={act}>
									<kbd>{keys}</kbd>
									{use}
								</button>
							)}
						</span>
					))}
				</canvas-keys>
				<canvas-acts>
					{ACTS.map(([label, act]) => (
						<button key={label} type="button" tabIndex={-1} onClick={act}>
							{label}
						</button>
					))}
				</canvas-acts>
			</footer>
		</desk-canvas>
	)
}
