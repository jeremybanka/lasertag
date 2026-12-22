import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, onMount, useGetter } from "@atom.io/spa"
import { CapabilityBoundary } from "@atom.io/spa/capability-boundary"
import { getState } from "atom.io"

import type { KeepKeysOptions } from "../foundations/focus.ts"
import { keepKeys } from "../foundations/focus.ts"
import { direction, keyOf } from "../foundations/keys.ts"
import { runCommand } from "../foundations/commands.ts"
import type { DeskInput, InputBinding } from "../foundations/modality.ts"
import { trackInput } from "../foundations/modality.ts"
import type { HoldCause, HoldOptions } from "../foundations/press.ts"
import { DESK_KEYS_REST, hold } from "../foundations/press.ts"
import type { Binding } from "../foundations/surface.ts"
import { DESK_WHEEL, WheelReader, wheelTravel } from "../foundations/wheel.ts"
import { ActionRail } from "./ActionRail.tsx"
import { NoiseGrain } from "../NoiseGrain.tsx"
import { SkyLight } from "../SkyLight.tsx"
import { SkyWindow } from "../SkyWindow.tsx"
import type { BarCommand, BarHint } from "./command-keys.ts"
import { useCommands } from "./command-keys.ts"
import { CommandBar } from "./CommandBar.tsx"
import { CommandPalette } from "./CommandPalette.tsx"
import type { Desk } from "./desk.ts"
import { DeskSpace } from "./DeskSpace.tsx"
import css from "./DeskWorld.module.css"
import { FLOATING } from "./floating.ts"
import { RowNote } from "./RowNote.tsx"

/** What the bar names, the most worth knowing first: a narrow one keeps those. */
const HINTS: readonly BarHint[] = [
	`hints`,
	{ keys: `wasd`, say: `move` },
	{ of: [`view-before`, `view-next`], say: `turn` },
	`zoom`,
	`undo`,
	`redo`,
]
const ACTS = [`undo`, `redo`, `zoom`]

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
 * What is on it is the app's, as `desk` takes it.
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
 * - Along the bottom is one bar (`CommandBar`), which says where the cursor is.
 *   The backtick opens the palette, which finds every command by name and
 *   pins one to a figure.
 * - What is done to a row is said on that row, and a question is asked
 *   where the thing it is about is. Nothing is announced from the edge of
 *   the window.
 * - Motion is sized to the input. Keys get the least.
 *
 * The input, the pointer's rest and the keys' ownership of the desk are
 * `overlake/foundations`': `trackInput`, `hold` and `keepKeys`.
 */
export function DeskWorld(props: { of: Desk }): SpaElement {
	const { of } = props
	const getView = useGetter(of.looking)
	const getHints = useGetter(of.hints)
	const getHint = useGetter(of.hint)
	const getPlace = useGetter(of.place)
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

	const commands = useCommands({
		name: of.key,
		home: () => {
			world?.focus({ preventScroll: true })
		},
		commands: () => {
			const far = getView().zoom === `out`
			return of.commands(getPlace().set, far).map((command): BarCommand => {
				if (command.id === `zoom`) return { ...command, on: far }
				if (command.id !== `hints`) return command
				const on = getHints()
				return { ...command, on, label: on ? `hints` : `hints off` }
			})
		},
	})
	const saying = (): boolean => commands.getPalette().stage === `open`

	const note = (input: DeskInput): void => {
		tracked?.note(input)
	}
	const spaceAt = (target: EventTarget | null): number | undefined =>
		target instanceof Element
			? datum(target.closest(`desk-space`), `space`)
			: undefined
	const columnAt = (
		target: EventTarget | null,
	): { space: number; index: number; element: HTMLElement } | undefined => {
		if (!(target instanceof Element)) return undefined
		const element = target.closest<HTMLElement>(`desk-column`)
		const space = datum(element, `space`)
		const index = datum(element, `column`)
		return element === null || space === undefined || index === undefined
			? undefined
			: { space, index, element }
	}
	const rowAt = (
		target: EventTarget | null,
	): { space: number; column: number; id: string } | undefined => {
		const column = columnAt(target)
		if (column === undefined || !(target instanceof Element)) return undefined
		const id = target.closest<HTMLElement>(`desk-row`)?.dataset[`id`]
		return id === undefined
			? undefined
			: { space: column.space, column: column.index, id }
	}

	/** Once the keys go quiet, the cursor row says what can be done to it. */
	const settle = (): void => {
		clearTimeout(rest)
		rest = setTimeout(() => {
			const view = getState(of.looking)
			if (
				getState(of.hints) &&
				view.zoom === `in` &&
				view.input === `keys` &&
				!saying()
			) {
				of.askHint(`keys`)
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
		const view = getState(of.looking)
		if (view.zoom === `out` || saying()) return
		if (cause === `keys`) {
			of.askHint(`keys`)
			return
		}
		if (at === undefined) return
		const row = rowAt(document.elementFromPoint(at.x, at.y))
		if (row === undefined) return
		if (cause === `rest`) {
			// Only a pointer at rest, on a desk that has stopped moving, asks;
			// and only while hints are on, and none are out already.
			if (tracked?.input !== `pointer` || performance.now() < steadyAt) return
			if (!getState(of.hints) || getState(of.hint).open) return
		}
		of.pointAt(row.space, row.column, row.id)
		of.askHint(`pointer`)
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
		const view = getState(of.looking)
		// Whatever the wheel does, the rows are about to move under the hints.
		clearTimeout(rest)
		of.closeHint()
		// Alt and the wheel zooms. So does a pinch, which arrives as Ctrl.
		if (event.altKey || event.ctrlKey) {
			event.preventDefault()
			altWheel = event.altKey
			const space = spaceAt(event.target)
			const input = event.ctrlKey ? `gesture` : `pointer`
			hear(event)
			step(delta, (way) => {
				note(input)
				if (way > 0) of.setZoom(`out`)
				else of.setZoom(`in`, space)
			})
			return
		}
		if (view.zoom === `out` || !(event.target instanceof Element)) return
		const at = columnAt(event.target)
		const onHeaders =
			event.target.closest(`desk-column > column-views`) !== null
		// Up and down over a list scrolls it, as everywhere.
		if (at === undefined || (!onHeaders && !sideways)) return
		event.preventDefault()
		const column = of.columns[at.space]?.[at.index]
		// Fingers going sideways carry the page with them, as on the phone.
		// A wheel sent sideways with Shift still turns it a click at a time.
		const fingers = !hear(event) && !event.shiftKey
		if (sideways && fingers) {
			note(`gesture`)
			const page = at.element.querySelector(`desk-list`)?.clientWidth ?? 0
			of.carry(column, dx, page)
			return
		}
		step(delta, (way) => {
			note(sideways ? `gesture` : `pointer`)
			of.turn(way, column)
		})
	}

	onMount(() => {
		world?.focus({ preventScroll: true })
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
				"--desk-across": getView().space % of.across,
				"--desk-down": Math.floor(getView().space / of.across),
				"--desk-wide": of.across,
				"--desk-deep": of.down,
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
							of.noteInput(input)
						}
					},
				})
				held = hold(element, { surface: `desk`, onHold: asked })
				// The keys belong to the desk: a press must not carry them off to a
				// button that is about to go away. The palette keeps its own.
				kept = keepKeys(element, { leave: `command-palette` })
			}}
			onPointerMove={(event) => {
				if (event.movementX === 0 && event.movementY === 0) return
				const target = event.target instanceof Element ? event.target : null
				// The rail is somewhere to click. Being on it changes nothing.
				if (target?.closest(`action-rail`)) return
				clearTimeout(rest)
				const hint = getState(of.hint)
				if (hint.open) {
					// A rail the pointer asked for holds while it stays on the row.
					const onRow = target?.closest(`desk-row`)?.id === hint.anchor
					if (hint.by === `pointer` && onRow) return
					if (hint.by === `keys` && approaching(event)) return
					of.closeHint()
				}
				if (getState(of.looking).zoom === `out`) {
					const space = spaceAt(event.target)
					if (space !== undefined) of.goToSpace(space)
					return
				}
				const row = rowAt(event.target)
				if (row === undefined || performance.now() < steadyAt) return
				of.pointAt(row.space, row.column, row.id)
			}}
			onClick={(event) => {
				if (getState(of.looking).zoom === `out`) {
					const space = spaceAt(event.target)
					if (space === undefined) return
					note(`pointer`)
					of.setZoom(`in`, space)
					return
				}
				of.closeHint()
				const row = rowAt(event.target)
				if (row === undefined) return
				of.pointAt(row.space, row.column, row.id)
				of.clickRow(
					row.id,
					event.shiftKey
						? `range`
						: event.ctrlKey || event.metaKey
							? `toggle`
							: `only`,
				)
				// A finger has no rest to ask with: its touch is the asking.
				if (event instanceof PointerEvent && event.pointerType === `touch`) {
					of.askHint(`pointer`)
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
				const command = commands.press(event)
				const key = keyOf(event)
				if (key === undefined && command === undefined) return
				const way = key === undefined ? undefined : direction(key, `desk`)
				const view = getState(of.looking)
				const hinted = getState(of.hint).open
				clearTimeout(rest)
				if (key === `?`) {
					if (of.toggleHints() && view.zoom === `in`) of.askHint(`keys`)
				} else if (way !== undefined) {
					if (event.shiftKey) of.panSpace(way)
					else of.moveCursor(way)
					settle()
				} else if (key === ` `) {
					of.toggleZoom()
					settle()
				} else if (key === `Enter`) {
					of.setZoom(`in`)
					settle()
				} else if (key === `Escape`) {
					if (hinted) of.closeHint()
					else if (!of.letGo()) of.setZoom(`out`)
				} else if (key === `Tab`) {
					// Asked for, the rail comes at once, hints on or off.
					if (view.zoom === `out`) return
					if (hinted) of.closeHint()
					else of.askHint(`keys`)
				} else if (key === `/` || command?.id === commands.say.id) {
					of.closeHint()
					commands.say.run()
				} else if (command !== undefined) {
					runCommand(command)
					// A rail that was out stays with the cursor through the act.
					const stays =
						hinted &&
						of
							.rowCommands(getPlace().set)
							.some(({ id }) => id === command.id) &&
						of.askHint(`keys`)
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
					{of.places.map((_, index) => (
						<DeskSpace key={index} of={of} index={index} />
					))}
				</desk-plane>
				{getView().zoom === `in` ? (
					<desk-sky>
						<SkyLight x={[0, 1]} />
					</desk-sky>
				) : null}
				<desk-hanging>
					<CapabilityBoundary capabilities={FLOATING}>
						<ActionRail of={of} />
						<RowNote of={of} />
					</CapabilityBoundary>
				</desk-hanging>
			</desk-glass>
			<CommandBar
				of={commands}
				name={getPlace().space}
				said={
					<>
						<span>{getPlace().view}</span>
						<span>{getPlace().position}</span>
					</>
				}
				count={getPlace().selected}
				hints={HINTS}
				acts={ACTS}
			/>
			{commands.getPalette().stage === `away` ? null : (
				<CommandPalette of={commands} />
			)}
		</desk-world>
	)
}
