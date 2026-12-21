import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import type { KeepKeysOptions } from "../../src/foundations/focus.ts"
import { keepKeys } from "../../src/foundations/focus.ts"
import { direction, keyOf, lookup } from "../../src/foundations/keys.ts"
import { ROLE_KEYS } from "../../src/foundations/commands.ts"
import type { DeskInput, InputBinding } from "../../src/foundations/modality.ts"
import { trackInput } from "../../src/foundations/modality.ts"
import type { HoldCause, HoldOptions } from "../../src/foundations/press.ts"
import { DESK_KEYS_REST, hold } from "../../src/foundations/press.ts"
import type { Binding } from "../../src/foundations/surface.ts"
import {
	DESK_WHEEL,
	WheelReader,
	wheelTravel,
} from "../../src/foundations/wheel.ts"
import { DESK_ACROSS, DESK_SPACES } from "./desk-data.ts"
import { ActionRail } from "./ActionRail.tsx"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { SkyLight } from "../../src/SkyLight.tsx"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import type { DeskHint } from "./desk-state.ts"
import {
	carryPivot,
	clickRow,
	closeHint,
	cursorRowId,
	DESK_COMMANDS,
	deskKey,
	deskCommandAtom,
	deskHintAtom,
	deskHintsAtom,
	deskSelectionAtom,
	deskViewAtom,
	goToSpace,
	moveCursor,
	noteInput,
	openRail,
	panSpace,
	pointAt,
	resetDesk,
	ROW_COMMANDS,
	setZoom,
	toggleHints,
	toggleZoom,
	turnPivot,
} from "./desk-state.ts"
import { DeskSpace } from "./DeskSpace.tsx"
import css from "./DeskWorld.module.css"
import { RowNote } from "./RowNote.tsx"
import { StatusLine } from "./StatusLine.tsx"

const KEYED = Object.fromEntries(
	DESK_COMMANDS.filter(
		(command) =>
			deskKey(command).length === 1 || deskKey(command).startsWith(`shift `),
	).map((command) => [deskKey(command), command] as const),
)

function datum(element: Element | null, name: string): number | undefined {
	const value =
		element instanceof HTMLElement ? element.dataset[name] : undefined
	return value === undefined ? undefined : Number(value)
}

/** How far a point is from a box, in CSS pixels; 0 inside it. */
function distance(box: DOMRect, x: number, y: number): number {
	return Math.hypot(
		Math.max(box.left - x, 0, x - box.right),
		Math.max(box.top - y, 0, y - box.bottom),
	)
}

/**
 * A desk: the Metro idea re-derived for a mouse, a keyboard and a trackpad.
 * Experimental, and a prototype: it lives with the stories.
 *
 * - The places are laid out on one plane, and the window looks at one of
 *   them. Alt and one notch of the wheel, a pinch, or Space pulls back to see
 *   them all, each reduced to its name and a sketch of itself.
 * - The wheel and the trackpad are not the same thing. One click of a wheel
 *   is one step, whatever it steps. Fingers on a trackpad carry a column's
 *   page sideways with them, the way a finger does on the phone.
 * - The pointer and the keys move the same cursor. WASD, HJKL and the arrows
 *   all move it; with Shift they slide the window to the next place.
 * - Single keys under the left hand act on the row under the cursor, with no
 *   mode to enter. Hints say which, hung under the cursor row: when the
 *   pointer rests on it, when it is right-clicked, when the keys rest, and
 *   on Tab or the menu key. `?` turns them off and on. Each hint is a button
 *   as well, for the pointer.
 * - What is done to a row is said on that row, and a question is asked
 *   where the thing it is about is. Nothing is announced from the edge of
 *   the window.
 * - Motion is sized to the input. Keys get the least.
 *
 * The input, the pointer's rest and the keys' ownership of the desk are
 * `overlake/foundations`': `trackInput`, `hold` and `keepKeys`.
 */
export function DeskWorld(props: { start?: `overview` | `rail` }): SpaElement {
	const getView = useGetter(deskViewAtom)
	const getHints = useGetter(deskHintsAtom)
	const getHint = useGetter(deskHintAtom)
	let world: HTMLElement | null = null
	let tracked: InputBinding | undefined
	let held: Binding<HoldOptions> | undefined
	let kept: Binding<KeepKeysOptions> | undefined
	let rest: ReturnType<typeof setTimeout> | undefined
	// One click of a wheel is one step; one swipe of a trackpad is one step.
	const wheel = new WheelReader(DESK_WHEEL)
	let steadyAt = 0
	let altWheel = false
	/** How far the pointer was from a rail the keys put out, as it moved. */
	let aim: number | undefined

	const note = (input: DeskInput): void => {
		tracked?.note(input)
	}
	const spaceAt = (target: EventTarget | null): number | undefined =>
		target instanceof Element
			? datum(target.closest(`desk-space`), `space`)
			: undefined
	const rowAt = (
		target: EventTarget | null,
	):
		| { space: number; column: number; index: number; id: string }
		| undefined => {
		if (!(target instanceof Element)) return undefined
		const row = target.closest<HTMLElement>(`desk-row`)
		const space = datum(row, `space`)
		const column = datum(row, `column`)
		const index = datum(row, `index`)
		const id = row?.dataset[`id`]
		if (
			space === undefined ||
			column === undefined ||
			index === undefined ||
			id === undefined
		) {
			return undefined
		}
		return { space, column, index, id }
	}

	/** Hang the hints off the row under the cursor, if it is there to hold them. */
	const showRail = (by: DeskHint[`by`]): boolean => {
		const id = cursorRowId()
		if (id === undefined || document.getElementById(id) === null) return false
		openRail(id, by)
		return true
	}
	/** Once the keys go quiet, the cursor row says what can be done to it. */
	const settle = (): void => {
		clearTimeout(rest)
		rest = setTimeout(() => {
			const view = getState(deskViewAtom)
			if (
				getState(deskHintsAtom) &&
				view.zoom === `in` &&
				view.input === `keys` &&
				!getState(deskCommandAtom).open
			) {
				showRail(`keys`)
			}
		}, DESK_KEYS_REST)
	}
	/**
	 * A rail the keys put out stays while the pointer heads for it, so that
	 * its hints can be pressed; the rows the pointer crosses on the way do not
	 * take the cursor. Once it turns away, the pointer has the cursor again.
	 */
	const approaching = (event: PointerEvent): boolean => {
		const rail = world?.querySelector(`action-rail[data-open]`)
		if (rail === null || rail === undefined) return false
		const now = distance(
			rail.getBoundingClientRect(),
			event.clientX,
			event.clientY,
		)
		const closer = aim === undefined || now < aim
		aim = now
		return closer
	}

	/** The pointer rested, the mouse's other button, or the menu key. */
	const asked = (
		cause: HoldCause,
		at: { x: number; y: number } | undefined,
	): void => {
		const view = getState(deskViewAtom)
		if (view.zoom === `out` || getState(deskCommandAtom).open) return
		if (cause === `keys`) {
			showRail(`keys`)
			return
		}
		if (at === undefined) return
		const row = rowAt(document.elementFromPoint(at.x, at.y))
		if (row === undefined) return
		if (cause === `rest`) {
			// Only a pointer at rest, on a desk that has stopped moving, asks;
			// and only while hints are on, and none are out already.
			if (tracked?.input !== `pointer` || performance.now() < steadyAt) return
			if (!getState(deskHintsAtom) || getState(deskHintAtom).open) return
		}
		pointAt(row.space, row.column, row.index)
		showRail(`pointer`)
	}

	/**
	 * The wheel steps what changes in steps, the zoom and a view turned from
	 * its headers, and fingers on a trackpad carry a column's page. Which of
	 * the two is heard is the `WheelReader`'s to say.
	 */
	const hear = (event: WheelEvent): boolean => wheel.hear(event)
	const step = (delta: number, act: (way: -1 | 1) => void): void => {
		wheel.step(delta, act)
	}

	const onWheel = (event: WheelEvent): void => {
		const { dx, delta, sideways } = wheelTravel(event)
		const view = getState(deskViewAtom)
		// Whatever the wheel does, the rows are about to move under the hints.
		clearTimeout(rest)
		closeHint()
		// Alt and the wheel zooms. So does a pinch, which arrives as Ctrl.
		if (event.altKey || event.ctrlKey) {
			event.preventDefault()
			altWheel = event.altKey
			const space = spaceAt(event.target)
			const input = event.ctrlKey ? `gesture` : `pointer`
			hear(event)
			step(delta, (way) => {
				note(input)
				if (way > 0) setZoom(`out`)
				else setZoom(`in`, space)
			})
			return
		}
		if (view.zoom === `out` || !(event.target instanceof Element)) return
		const column = event.target.closest<HTMLElement>(`desk-column`)
		const onHeaders = event.target.closest(`desk-column > header`) !== null
		// Up and down over a list scrolls it, as everywhere.
		if (column === null || (!onHeaders && !sideways)) return
		event.preventDefault()
		const space = datum(column, `space`)
		const index = datum(column, `column`)
		// Fingers going sideways carry the page with them, as on the phone.
		// A wheel sent sideways with Shift still turns it a click at a time.
		const fingers = !hear(event) && !event.shiftKey
		if (sideways && fingers && space !== undefined && index !== undefined) {
			note(`gesture`)
			const page = column.querySelector(`desk-list`)?.clientWidth ?? 0
			carryPivot(space, index, dx, page)
			return
		}
		step(delta, (way) => {
			note(sideways ? `gesture` : `pointer`)
			turnPivot(way, space, index)
		})
	}

	onMount(() => {
		resetDesk(props.start === `overview` ? `out` : `in`)
		world?.focus({ preventScroll: true })
		if (props.start === `rail`) {
			pointAt(0, 0, 5)
			note(`keys`)
			requestAnimationFrame(() => showRail(`keys`))
		}
	})
	onCleanup(() => {
		clearTimeout(rest)
		wheel.reset()
		world?.removeEventListener(`wheel`, onWheel)
		tracked?.dispose()
		held?.dispose()
		kept?.dispose()
	})
	// A rail put out anew, from anywhere, is aimed at afresh.
	onCommit(
		() => (getHint().open ? `${getHint().by} ${getHint().anchor}` : ``),
		() => {
			aim = undefined
		},
	)
	// Rows fly past the pointer while the plane zooms; ignore it until then.
	onCommit(
		() => getView().zoom,
		() => {
			steadyAt = performance.now() + 450
		},
	)

	return (
		<desk-world
			class={css.class}
			tabIndex={0}
			aria-label="Desk"
			data-zoom={getView().zoom}
			data-hints={getHints() ? `on` : `off`}
			style={{
				"--desk-across": getView().space % DESK_ACROSS,
				"--desk-down": Math.floor(getView().space / DESK_ACROSS),
			}}
			ref={(element) => {
				if (element === world) return
				world?.removeEventListener(`wheel`, onWheel)
				tracked?.dispose()
				held?.dispose()
				kept?.dispose()
				world = element
				tracked = undefined
				held = undefined
				kept = undefined
				if (element === null) return
				// Not passive: the wheel has to be kept from scrolling and zooming.
				element.addEventListener(`wheel`, onWheel, { passive: false })
				// `data-input` is written here, and the atom follows for the rows.
				tracked = trackInput(element, {
					surface: `desk`,
					onChange: (input) => {
						if (
							input === `keys` ||
							input === `pointer` ||
							input === `gesture`
						) {
							noteInput(input)
						}
					},
				})
				held = hold(element, { surface: `desk`, onHold: asked })
				// The keys belong to the desk: a press must not carry them off to a
				// button that is about to go away. The command line keeps its own.
				kept = keepKeys(element, { leave: `command-line` })
			}}
			onPointerMove={(event) => {
				if (event.movementX === 0 && event.movementY === 0) return
				const target = event.target instanceof Element ? event.target : null
				// The rail is somewhere to click. Being on it changes nothing.
				if (target?.closest(`action-rail`)) return
				clearTimeout(rest)
				const hint = getState(deskHintAtom)
				if (hint.open) {
					// A rail the pointer asked for holds while it stays on the row.
					const onRow = target?.closest(`desk-row`)?.id === hint.anchor
					if (hint.by === `pointer` && onRow) return
					if (hint.by === `keys` && approaching(event)) return
					closeHint()
				}
				if (getState(deskViewAtom).zoom === `out`) {
					const space = spaceAt(event.target)
					if (space !== undefined) goToSpace(space)
					return
				}
				const row = rowAt(event.target)
				if (row === undefined || performance.now() < steadyAt) return
				pointAt(row.space, row.column, row.index)
			}}
			onClick={(event) => {
				if (getState(deskViewAtom).zoom === `out`) {
					const space = spaceAt(event.target)
					if (space === undefined) return
					note(`pointer`)
					setZoom(`in`, space)
					return
				}
				closeHint()
				const row = rowAt(event.target)
				if (row === undefined) return
				pointAt(row.space, row.column, row.index)
				clickRow(
					row.id,
					event.shiftKey
						? `range`
						: event.ctrlKey || event.metaKey
							? `toggle`
							: `only`,
				)
				// A finger has no rest to ask with: its touch is the asking.
				if (event instanceof PointerEvent && event.pointerType === `touch`) {
					showRail(`pointer`)
				}
			}}
			onKeyUp={(event) => {
				// Alt alone opens the browser's menu on some systems.
				if (event.key === `Alt` && altWheel) {
					event.preventDefault()
					altWheel = false
				}
			}}
			onKeyDown={(event) => {
				if (event.target instanceof HTMLInputElement) return
				const key = keyOf(event)
				if (key === undefined) return
				const way = direction(key, `desk`)
				const command = lookup(event, KEYED)
				const view = getState(deskViewAtom)
				const hinted = getState(deskHintAtom).open
				clearTimeout(rest)
				if (key === `?`) {
					if (toggleHints() && view.zoom === `in`) showRail(`keys`)
				} else if (way !== undefined) {
					if (event.shiftKey) panSpace(way)
					else moveCursor(way)
					settle()
				} else if (key === ` `) {
					toggleZoom()
					settle()
				} else if (key === `Enter`) {
					setZoom(`in`)
					settle()
				} else if (key === `Escape`) {
					if (hinted) closeHint()
					else if (getState(deskSelectionAtom).length > 0) {
						setState(deskSelectionAtom, [])
					} else setZoom(`out`)
				} else if (key === `Tab`) {
					// Asked for, the rail comes at once, hints on or off.
					if (view.zoom === `out`) return
					if (hinted) closeHint()
					else showRail(`keys`)
				} else if (key === `/` || ROLE_KEYS.palette.includes(key)) {
					closeHint()
					setState(deskCommandAtom, { open: true, query: ``, index: 0 })
				} else if (key === `[` || key === `]`) {
					turnPivot(key === `]` ? 1 : -1)
					settle()
				} else if (command !== undefined) {
					// Far away there is no row to act on: only the places answer.
					if (view.zoom === `out` && !/^\d$/.test(key)) return
					command.run()
					// A rail that was out stays with the cursor through the act.
					const stays =
						hinted && ROW_COMMANDS.includes(command) && showRail(`keys`)
					if (!stays) settle()
				} else {
					return
				}
				event.preventDefault()
			}}
		>
			<NoiseGrain />
			<desk-glass>
				{getView().zoom === `out` ? (
					<desk-panes>
						<SkyWindow />
					</desk-panes>
				) : null}
				<desk-plane>
					{DESK_SPACES.map((_, index) => (
						<DeskSpace key={index} index={index} />
					))}
				</desk-plane>
				{getView().zoom === `in` ? (
					<desk-sky>
						<SkyLight x={[0, 1]} />
					</desk-sky>
				) : null}
				<ActionRail />
				<RowNote />
			</desk-glass>
			<StatusLine />
		</desk-world>
	)
}
