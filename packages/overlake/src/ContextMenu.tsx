import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import type { StyleObject } from "@atom.io/spa/jsx-runtime"

import css from "./ContextMenu.module.css"
import { NoiseGrain } from "./NoiseGrain.tsx"
import type { LayerOptions } from "./foundations/layers.ts"
import { layer } from "./foundations/layers.ts"
import type { HoldOptions } from "./foundations/press.ts"
import { hold } from "./foundations/press.ts"
import type { RovingOptions } from "./foundations/roving.ts"
import { roving } from "./foundations/roving.ts"
import type { Binding } from "./foundations/surface.ts"
import { contextMenuAtoms } from "./state/disclosure.ts"
import { tilt } from "./tilt.ts"

export type ContextMenuItem = {
	label: string
	disabled?: boolean
	onSelect?: () => void
}

/** How wide the sheet is where there is room, in the stylesheet's units. */
const MENU_WIDTH = 480
/** A target taller than this share of the window cannot have it hung beside it. */
const LARGE = 1 / 3

/** One of the stylesheet's units, in pixels: a twentieth of a rem. */
function unit(element: Element): number {
	const root = element.ownerDocument.documentElement
	return Number.parseFloat(getComputedStyle(root).fontSize) / 20
}

/**
 * Commands for the thing it wraps. Press and hold the target (or right-click
 * it, or press the menu key or Shift+F10 on it) and a white sheet unfolds
 * beside it: a line is drawn across, then the sheet drops open. It lines up
 * with the target and does not cover it, so what the commands are for stays
 * in view; a mouse far along a wide row has it under the pointer. With
 * `trigger="press"` an ordinary press opens it too, which makes this the
 * library's dropdown menu as well.
 *
 * It is a menu: the arrows walk its items and come round at the ends, Home
 * and End go to the first and last, and typing an item's first letters goes
 * to it. Escape, the back button or a touch beside it folds it away.
 */
export function ContextMenu(
	props: ForwardableProps<{
		children?: Children
		items: ContextMenuItem[]
		trigger?: `hold` | `press`
	}>,
): SpaElement {
	const id = useId()
	const getMenu = useGetter(contextMenuAtoms, id)
	const setMenu = useSetter(contextMenuAtoms, id)
	const dispose = useDisposal()
	let dialog: HTMLDialogElement | null = null
	let menu: HTMLMenuElement | null = null
	let held: Binding<HoldOptions> | undefined
	let layered: Binding<LayerOptions> | undefined
	let walked: Binding<RovingOptions> | undefined
	const layering = (): LayerOptions => ({
		open: getMenu().open,
		surface: `phone`,
		onDismiss: () => {
			fold()
		},
	})
	const items = (): HTMLElement[] => [
		...(menu?.querySelectorAll<HTMLElement>(`button`) ?? []),
	]
	const walking = (): RovingOptions => ({
		surface: `phone`,
		items,
		active: () => items().findIndex((item) => item === document.activeElement),
		onMove: () => {},
		loop: true,
		label: (item) => item.textContent ?? undefined,
	})
	onCleanup(() => {
		held?.dispose()
		layered?.dispose()
		walked?.dispose()
		dispose(contextMenuAtoms, id)
	})
	onCommit(
		() => getMenu().open,
		(open) => {
			layered?.update(layering())
			if (dialog === null) return
			if (open && !dialog.open) dialog.showModal()
			if (!open && dialog.open) dialog.close()
			walked?.update(walking())
		},
	)
	/** Where a mouse last pressed the target. */
	let pressed: { x: number; y: number } | null = null
	const unfold = (target: Element): void => {
		const rect = target.getBoundingClientRect()
		const at = pressed ?? { x: rect.left, y: rect.top + rect.height / 2 }
		pressed = null
		const below = at.y < window.innerHeight / 2
		// It hangs from its target and leaves it in view, and lines up with it.
		// Only a target too big for that has the menu where the mouse is.
		const tall = rect.height > window.innerHeight * LARGE
		const top = tall ? at.y : rect.bottom
		const bottom = tall ? at.y : rect.top
		const reach = MENU_WIDTH * unit(target)
		const beside = at.x > rect.left + reach
		setMenu({
			open: true,
			side: below ? `below` : `above`,
			edge: below ? top : window.innerHeight - bottom,
			left: Math.max(beside || tall ? at.x : rect.left, 0),
			lead: Math.max(rect.left, 0),
		})
	}
	const fold = (): void => {
		setMenu((now) => (now.open ? { ...now, open: false } : now))
	}
	const placement = (): StyleObject => {
		const menu = getMenu()
		const edge = `${menu.edge}px`
		const across = {
			"--menu-left": `${menu.left}px`,
			"--menu-lead": `${menu.lead}px`,
		}
		return menu.side === `below`
			? { ...across, top: edge, bottom: `auto` }
			: { ...across, top: `auto`, bottom: edge }
	}
	return (
		<context-menu class={css.class}>
			<menu-target
				ref={(element) => {
					if (element === null || held !== undefined) return
					held = hold(element, {
						surface: `phone`,
						onHold: () => {
							unfold(element)
						},
					})
				}}
				onPointerDown={(event) => {
					pressed =
						event.pointerType === `mouse` && props.trigger !== `press`
							? { x: event.clientX, y: event.clientY }
							: null
				}}
				onClick={(event) => {
					if (props.trigger === `press`) unfold(event.currentTarget)
				}}
			>
				{props.children}
			</menu-target>
			<dialog
				ref={(element) => {
					dialog = element
					if (element !== null && layered === undefined) {
						layered = layer(element, layering())
					}
				}}
				data-side={getMenu().side}
				style={placement()}
			>
				<menu
					role="menu"
					ref={(element) => {
						menu = element
						if (element !== null && walked === undefined) {
							walked = roving(element, walking())
						}
					}}
				>
					<NoiseGrain />
					{props.items.map((item, index) => (
						<li key={index} role="none">
							<button
								type="button"
								role="menuitem"
								disabled={item.disabled}
								onClick={() => {
									fold()
									item.onSelect?.()
								}}
								{...tilt}
							>
								{item.label}
							</button>
						</li>
					))}
				</menu>
			</dialog>
		</context-menu>
	)
}
