import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { DESK_ACROSS, DESK_SPACES } from "./desk-data.ts"
import { ActionRail } from "./ActionRail.tsx"
import {
	carryPivot,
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

/** How long the pointer rests on a row before the row hangs its hints out. */
const DWELL = 650
/** How long the keys rest before the cursor row hangs its hints out. */
const REST = 450
/** How much travel on a trackpad makes one step, in CSS pixels. */
const NOTCH = 50
/** How long the wheel is quiet before its next event begins a new turn. */
const QUIET = 140
/** How long a small first event waits for a second before it is a click. */
const LONE = 45
/** The least travel that is meant, in CSS pixels. */
const MEANT = 3

/** The wheel's old measures, which browsers still send beside the new. */
type LegacyWheel = { wheelDeltaX?: number; wheelDeltaY?: number }

const KEYED = new Map(
	DESK_COMMANDS.filter(
		(command) => command.key.length === 1 || command.key.startsWith(`shift `),
	).map((command) => [command.key, command] as const),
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
 * - The wheel and the trackpad are not the same thing. One click of a wheel
 *   is one step, whatever it steps. Fingers on a trackpad carry a column's
 *   page sideways with them, the way a finger does on the phone.
 * - The pointer and the keys move the same cursor. WASD, HJKL and the arrows
 *   all move it; with Shift they slide the window to the next place.
 * - Single keys under the left hand act on the row under the cursor, with no
 *   mode to enter. Hints say which, hung under the cursor row: when the
 *   pointer rests on it, when it is right-clicked, and when the keys rest.
 *   `?` turns them off and on.
 * - What is done to a row is said on that row, and a question is asked
 *   where the thing it is about is. Nothing is announced from the edge of
 *   the window.
 * - Motion is sized to the input. Keys get the least.
 */
export function DeskWorld(props: { start?: `overview` | `rail` }): SpaElement {
	const getView = useGetter(deskViewAtom)
	const getHints = useGetter(deskHintsAtom)
	let world: HTMLElement | null = null
	let dwell: ReturnType<typeof setTimeout> | undefined
	let rest: ReturnType<typeof setTimeout> | undefined
	let swept = 0
	let heardAt = 0
	let armed = true
	let clicking = false
	let lone: ReturnType<typeof setTimeout> | undefined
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
	 * Take a wheel event into the turn it belongs to, and say whether that
	 * turn is a wheel going round in clicks or fingers moving on a trackpad.
	 * No browser says which, so this goes by what each sends:
	 *
	 * - A wheel measured in lines or pages is a wheel.
	 * - So is one whose old measure is a whole number of 120s, which is what
	 *   a click has been since the first wheel mouse, unless it is only three
	 *   times the new measure, which is how one system reports a trackpad.
	 * - So is a turn that begins with a jump of `NOTCH` or more. Fingers
	 *   start slowly.
	 */
	const hear = (
		event: WheelEvent,
		delta: number,
		sideways: boolean,
	): boolean => {
		const now = performance.now()
		if (now - heardAt > QUIET) {
			swept = 0
			armed = true
			clicking = Math.abs(delta) >= NOTCH
		}
		heardAt = now
		clearTimeout(lone)
		const old = event as LegacyWheel
		const legacy = Math.abs((sideways ? old.wheelDeltaX : old.wheelDeltaY) ?? 0)
		if (
			event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL ||
			(legacy > 0 && legacy % 120 === 0 && legacy !== Math.abs(delta) * 3)
		) {
			clicking = true
		}
		return clicking
	}

	/**
	 * Turn wheel travel into steps, for what changes in steps: the zoom, and
	 * a view turned from its headers.
	 *
	 * Every click of a wheel is a step, so one click is always enough. A
	 * trackpad sends a stream that goes on after the fingers lift, so one
	 * swipe is one step however long it coasts. And a small event that
	 * nothing follows was a click after all, from a wheel this could not
	 * recognize: it is a step too, a moment late.
	 */
	const step = (delta: number, act: (way: -1 | 1) => void): void => {
		if (clicking) {
			act(delta > 0 ? 1 : -1)
			return
		}
		if (!armed) return
		swept += delta
		const way = swept > 0 ? 1 : -1
		if (Math.abs(swept) >= NOTCH) {
			armed = false
			act(way)
			return
		}
		lone = setTimeout(() => {
			if (Math.abs(swept) < MEANT) return
			// Whatever comes next is a new turn of the wheel.
			heardAt = 0
			act(way)
		}, LONE)
	}

	const onWheel = (event: WheelEvent): void => {
		const scale = event.deltaMode === WheelEvent.DOM_DELTA_LINE ? 40 : 1
		const dx = event.deltaX * scale
		const dy = event.deltaY * scale
		const sideways = Math.abs(dx) > Math.abs(dy)
		const delta = sideways ? dx : dy
		const view = getState(deskViewAtom)
		// Whatever the wheel does, the rows are about to move under the hints.
		clearTimeout(dwell)
		clearTimeout(rest)
		closeHint()
		// Alt and the wheel zooms. So does a pinch, which arrives as Ctrl.
		if (event.altKey || event.ctrlKey) {
			event.preventDefault()
			altWheel = event.altKey
			const space = spaceAt(event.target)
			const input = event.ctrlKey ? `gesture` : `pointer`
			hear(event, delta, sideways)
			step(delta, (way) => {
				noteInput(input)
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
		const fingers = !hear(event, delta, sideways) && !event.shiftKey
		if (sideways && fingers && space !== undefined && index !== undefined) {
			noteInput(`gesture`)
			const page = column.querySelector(`desk-list`)?.clientWidth ?? 0
			carryPivot(space, index, dx, page)
			return
		}
		step(delta, (way) => {
			noteInput(sideways ? `gesture` : `pointer`)
			turnPivot(way, space, index)
		})
	}

	onMount(() => {
		resetDesk(props.start === `overview` ? `out` : `in`)
		world?.focus({ preventScroll: true })
		if (props.start === `rail`) {
			pointAt(0, 0, 5)
			noteInput(`keys`)
			requestAnimationFrame(showRail)
		}
	})
	onCleanup(() => {
		clearTimeout(dwell)
		clearTimeout(rest)
		clearTimeout(lone)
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
				if (hint.open) {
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
				dwell = setTimeout(showRail, DWELL)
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
					event.target.closest(`action-rail`) !== null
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
				showRail()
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
				const command =
					(event.shiftKey ? KEYED.get(`shift ${key}`) : undefined) ??
					KEYED.get(key)
				const view = getState(deskViewAtom)
				const hinted = getState(deskHintAtom).open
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
					if (hinted) closeHint()
					else if (getState(deskSelectionAtom).length > 0) {
						setState(deskSelectionAtom, [])
					} else setZoom(`out`)
				} else if (key === `Tab`) {
					// Asked for, the rail comes at once, hints on or off.
					if (view.zoom === `out`) return
					noteInput(`keys`)
					if (hinted) closeHint()
					else showRail()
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
					const kept = hinted && ROW_COMMANDS.includes(command) && showRail()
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
				<RowNote />
			</desk-glass>
			<StatusLine />
		</desk-world>
	)
}
