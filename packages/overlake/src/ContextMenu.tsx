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

/**
 * Commands for the thing it wraps. Press and hold the target (or right-click
 * it, or press the menu key or Shift+F10 on it) and a white sheet unfolds
 * beside it: a line is drawn across, then the sheet drops open. With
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
	/** Where a mouse last pressed the target: its menu opens there. */
	let pressed: { x: number; y: number } | null = null
	const unfold = (target: Element): void => {
		const rect = target.getBoundingClientRect()
		const from = pressed ?? {
			x: rect.left,
			y: rect.top + rect.height / 2,
		}
		const below = from.y < window.innerHeight / 2
		// Under a finger the menu hangs from its row; a mouse has it at the pointer.
		const top = pressed === null ? rect.bottom : from.y
		const bottom = pressed === null ? rect.top : from.y
		pressed = null
		setMenu({
			open: true,
			side: below ? `below` : `above`,
			edge: below ? top : window.innerHeight - bottom,
			left: Math.max(from.x, 0),
		})
	}
	const fold = (): void => {
		setMenu((now) => (now.open ? { ...now, open: false } : now))
	}
	const placement = (): StyleObject => {
		const menu = getMenu()
		const edge = `${menu.edge}px`
		// As far right as its target, and no further than leaves it whole.
		const left = `min(${menu.left}px, calc(100vw - var(--menu-width)))`
		return menu.side === `below`
			? { left, top: edge, bottom: `auto` }
			: { left, top: `auto`, bottom: edge }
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
