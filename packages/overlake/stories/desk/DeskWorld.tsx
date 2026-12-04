import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { DESK_ACROSS, DESK_SPACES } from "./desk-data.ts"
import { ActionRail } from "./ActionRail.tsx"
import {
	clickRow,
	closeHint,
	cursorRowId,
	DESK_COMMANDS,
	deskCommandAtom,
	deskHintAtom,
	deskHintsAtom,
	deskSelectionAtom,
	deskViewAtom,
	DIRECTION_KEYS,
	goToSpace,
	moveCursor,
	noteInput,
	openFan,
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
import { placeHints } from "./hint-placement.ts"
import { KeyFan } from "./KeyFan.tsx"
import { StatusLine } from "./StatusLine.tsx"

/** How long the pointer rests on a row before its hints spring out. */
const DWELL = 650
/** How long the keys rest before the cursor row hangs its hints out. */
const REST = 450
/** How far the pointer may stray from open hints before they close. */
const LEASH = 40
/** How close hints may come to the edge of the window. */
const EDGE = 6
/** How much wheel travel makes one step, in CSS pixels. */
const NOTCH = 50

const KEYED = new Map(
	DESK_COMMANDS.filter((command) => command.key.length === 1).map(
		(command) => [command.key, command] as const,
	),
)

function datum(element: Element | null, name: string): number | undefined {
	const value =
		element instanceof HTMLElement ? element.dataset[name] : undefined
	return value === undefined ? undefined : Number(value)
}

/**
 * A desk: the Metro idea re-derived for a mouse, a keyboard and a trackpad.
 * Experimental, and a prototype: it lives with the stories.
 *
 * - The places are laid out on one plane, and the window looks at one of
 *   them. Alt and one notch of the wheel, a pinch, or Space pulls back to see
 *   them all, each reduced to its name and a sketch of itself.
 * - The pointer and the keys move the same cursor. WASD, HJKL and the arrows
 *   all move it; with Shift they slide the window to the next place.
 * - Single keys under the left hand act on the row under the cursor, with no
 *   mode to enter. Hints say which: sprung from the pointer when it rests,
 *   below it and to its right, and hung off the cursor row when the keys
 *   rest. `?` turns them off and on.
 * - Motion is sized to the input. Keys get the least.
 */
export function DeskWorld(props: {
	start?: `keys` | `overview` | `rail`
}): SpaElement {
	const getView = useGetter(deskViewAtom)
	const getHints = useGetter(deskHintsAtom)
	let world: HTMLElement | null = null
	let dwell: ReturnType<typeof setTimeout> | undefined
	let rest: ReturnType<typeof setTimeout> | undefined
	let swept = 0
	let sweptAt = 0
	let armed = true
	let steadyAt = 0
	let altWheel = false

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
	const showRail = (): boolean => {
		const id = cursorRowId()
		if (id === undefined || document.getElementById(id) === null) return false
		openRail(id)
		return true
	}
	/**
	 * Spring the hints from a point in the window. The point is not moved to
	 * make room: the hints take whatever shape fits below and to the right
	 * of it, over the status line if need be. Only hard against the right
	 * edge does nothing fit, and there the row carries them instead.
	 */
	const showFan = (clientX: number, clientY: number): void => {
		if (world === null) return
		const box = world.getBoundingClientRect()
		const layout = placeHints(ROW_COMMANDS.length, {
			right: box.right - clientX - EDGE,
			below: box.bottom - clientY - EDGE,
		})
		if (layout === undefined) showRail()
		else openFan(clientX - box.left, clientY - box.top, layout)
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
				showRail()
			}
		}, REST)
	}

	/**
	 * Turn wheel travel into steps. A mouse wheel moves in notches and each
	 * one is a step. A trackpad sends a stream that goes on after the fingers
	 * lift, so one swipe is one step however long it coasts.
	 */
	const sweep = (delta: number): -1 | 0 | 1 => {
		const now = performance.now()
		const notched = Math.abs(delta) >= NOTCH
		if (now - sweptAt > 140) {
			swept = 0
			armed = true
		}
		sweptAt = now
		if (!armed && !notched) return 0
		swept += delta
		if (Math.abs(swept) < NOTCH) return 0
		const way = swept > 0 ? 1 : -1
		swept = 0
		armed = notched
		return way
	}

	const onWheel = (event: WheelEvent): void => {
		const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : 1
		const dx = event.deltaX * scale
		const dy = event.deltaY * scale
		const sideways = Math.abs(dx) > Math.abs(dy)
		const view = getState(deskViewAtom)
		// Whatever the wheel does, the rows are about to move under the hints.
		clearTimeout(dwell)
		clearTimeout(rest)
		closeHint()
		// Alt and the wheel zooms. So does a pinch, which arrives as Ctrl.
		if (event.altKey || event.ctrlKey) {
			event.preventDefault()
			altWheel = event.altKey
			const way = sweep(sideways ? dx : dy)
			if (way === 0) return
			noteInput(event.ctrlKey ? `gesture` : `pointer`)
			if (way > 0) setZoom(`out`)
			else setZoom(`in`, spaceAt(event.target))
			return
		}
		if (view.zoom === `out` || !(event.target instanceof Element)) return
		const column = event.target.closest(`desk-column`)
		const onHeaders = event.target.closest(`desk-column > header`) !== null
		// Up and down over a list scrolls it, as everywhere.
		if (column === null || (!onHeaders && !sideways)) return
		event.preventDefault()
		const way = sweep(sideways ? dx : dy)
		if (way === 0) return
		noteInput(sideways ? `gesture` : `pointer`)
		turnPivot(way, datum(column, `space`), datum(column, `column`))
	}

	onMount(() => {
		resetDesk(props.start === `overview` ? `out` : `in`)
		world?.focus({ preventScroll: true })
		if (props.start === `keys`) {
			pointAt(0, 0, 5)
			requestAnimationFrame(() => {
				const id = cursorRowId()
				const box = id && document.getElementById(id)?.getBoundingClientRect()
				if (box) showFan(box.left + 220, box.top + box.height / 2)
			})
		}
		if (props.start === `rail`) {
			pointAt(0, 0, 5)
			noteInput(`keys`)
			requestAnimationFrame(showRail)
		}
	})
	onCleanup(() => {
		clearTimeout(dwell)
		clearTimeout(rest)
		world?.removeEventListener(`wheel`, onWheel)
	})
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
			data-input={getView().input}
			data-hints={getHints() ? `on` : `off`}
			data-accent={DESK_SPACES[getView().space]?.hue}
			style={`--desk-across: ${getView().space % DESK_ACROSS}; --desk-down: ${Math.floor(getView().space / DESK_ACROSS)}`}
			ref={(element) => {
				world?.removeEventListener(`wheel`, onWheel)
				world = element
				// Not passive: the wheel has to be kept from scrolling and zooming.
				element?.addEventListener(`wheel`, onWheel, { passive: false })
			}}
			onMouseDown={(event) => {
				// The keys belong to the desk: a press must not carry focus off
				// to a button that is about to go away.
				if (event.target instanceof HTMLInputElement) return
				event.preventDefault()
				if (
					event.target instanceof Element &&
					event.target.closest(`command-line`) === null
				) {
					world?.focus({ preventScroll: true })
				}
			}}
			onPointerMove={(event) => {
				if (event.movementX === 0 && event.movementY === 0) return
				const target = event.target instanceof Element ? event.target : null
				// The rail is somewhere to click. Being on it changes nothing.
				if (target?.closest(`action-rail`)) return
				clearTimeout(dwell)
				clearTimeout(rest)
				const keyed = getState(deskViewAtom).input === `keys`
				noteInput(`pointer`)
				const hint = getState(deskHintAtom)
				if (hint.surface === `fan` && hint.layout && world !== null) {
					// Open, the fan holds until the pointer leaves the box it fills.
					const box = world.getBoundingClientRect()
					const x = event.clientX - box.left - hint.x
					const y = event.clientY - box.top - hint.y
					if (
						x > -LEASH &&
						y > -LEASH &&
						x < hint.layout.width + LEASH &&
						y < hint.layout.height + LEASH
					) {
						return
					}
					closeHint()
				} else if (hint.surface === `rail`) {
					// A rail the pointer asked for holds while it stays on the row.
					if (!keyed && target?.closest(`desk-row`)?.id === hint.anchor) return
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
				if (!getState(deskHintsAtom)) return
				const { clientX, clientY } = event
				dwell = setTimeout(() => {
					showFan(clientX, clientY)
				}, DWELL)
			}}
			onPointerLeave={() => {
				clearTimeout(dwell)
			}}
			onClick={(event) => {
				clearTimeout(dwell)
				if (getState(deskViewAtom).zoom === `out`) {
					const space = spaceAt(event.target)
					if (space === undefined) return
					noteInput(`pointer`)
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
			}}
			onContextMenu={(event) => {
				// The hints are the menu: there is not another one behind them.
				if (
					event.target instanceof Element &&
					event.target.closest(`key-fan, action-rail`) !== null
				) {
					event.preventDefault()
					return
				}
				const row = rowAt(event.target)
				if (row === undefined || getState(deskViewAtom).zoom === `out`) return
				event.preventDefault()
				clearTimeout(dwell)
				pointAt(row.space, row.column, row.index)
				noteInput(`pointer`)
				showFan(event.clientX, event.clientY)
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
				if (event.ctrlKey || event.metaKey || event.altKey) return
				const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
				const direction = DIRECTION_KEYS[key]
				const command = KEYED.get(key)
				const view = getState(deskViewAtom)
				const hinted = getState(deskHintAtom).surface
				clearTimeout(dwell)
				clearTimeout(rest)
				if (key === `?`) {
					noteInput(`keys`)
					if (toggleHints() && view.zoom === `in`) showRail()
				} else if (direction !== undefined) {
					noteInput(`keys`)
					if (event.shiftKey) panSpace(direction)
					else moveCursor(direction)
					settle()
				} else if (key === ` `) {
					noteInput(`keys`)
					toggleZoom()
					settle()
				} else if (key === `Enter`) {
					noteInput(`keys`)
					setZoom(`in`)
					settle()
				} else if (key === `Escape`) {
					noteInput(`keys`)
					if (hinted !== `none`) closeHint()
					else if (getState(deskSelectionAtom).length > 0) {
						setState(deskSelectionAtom, [])
					} else setZoom(`out`)
				} else if (key === `Tab`) {
					// Asked for, the rail comes at once, hints on or off.
					if (view.zoom === `out`) return
					noteInput(`keys`)
					if (hinted === `none`) showRail()
					else closeHint()
				} else if (key === `\`` || key === `/`) {
					closeHint()
					setState(deskCommandAtom, { open: true, query: ``, index: 0 })
				} else if (key === `[` || key === `]`) {
					noteInput(`keys`)
					turnPivot(key === `]` ? 1 : -1)
					settle()
				} else if (command !== undefined) {
					// Far away there is no row to act on: only the places answer.
					if (view.zoom === `out` && !/^\d$/.test(key)) return
					noteInput(`keys`)
					command.run()
					// A rail that was out stays with the cursor through the act.
					const kept =
						hinted === `rail` && ROW_COMMANDS.includes(command) && showRail()
					if (!kept) settle()
				} else {
					return
				}
				event.preventDefault()
			}}
		>
			<desk-glass>
				<desk-plane>
					{DESK_SPACES.map((_, index) => (
						<DeskSpace key={index} index={index} />
					))}
				</desk-plane>
				<ActionRail />
			</desk-glass>
			<StatusLine />
			<KeyFan />
		</desk-world>
	)
}
