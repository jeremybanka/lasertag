import type { Children, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./ContextMenu.module.css"
import { contextMenuAtoms } from "./state/disclosure.ts"
import { tilt } from "./tilt.ts"

export type ContextMenuItem = {
	label: string
	disabled?: boolean
	onSelect?: () => void
}

const HOLD = 500

/**
 * Commands for the thing it wraps. Press and hold the target (or right-click
 * it) and a white sheet unfolds beside it: a line is drawn across, then the
 * sheet drops open. With `trigger="press"` an ordinary press opens it too,
 * which makes this the library's dropdown menu as well.
 */
export function ContextMenu(props: {
	children?: Children
	items: ContextMenuItem[]
	trigger?: `hold` | `press`
}): SpaElement {
	const id = useId()
	const getMenu = useGetter(contextMenuAtoms, id)
	const setMenu = useSetter(contextMenuAtoms, id)
	const dispose = useDisposal()
	let dialog: HTMLDialogElement | null = null
	let hold: ReturnType<typeof setTimeout> | undefined
	onCleanup(() => {
		clearTimeout(hold)
		dispose(contextMenuAtoms, id)
	})
	onCommit(
		() => getMenu().open,
		(open) => {
			if (dialog === null) return
			if (open && !dialog.open) dialog.showModal()
			if (!open && dialog.open) dialog.close()
		},
	)
	const unfold = (target: Element): void => {
		const rect = target.getBoundingClientRect()
		const below = rect.top + rect.height / 2 < window.innerHeight / 2
		setMenu({
			open: true,
			side: below ? `below` : `above`,
			edge: below ? rect.bottom : window.innerHeight - rect.top,
			left: Math.max(rect.left, 0),
		})
	}
	const fold = (): void => {
		setMenu((now) => (now.open ? { ...now, open: false } : now))
	}
	const placement = (): string => {
		const menu = getMenu()
		return menu.side === `below`
			? `left: ${menu.left}px; top: ${menu.edge}px; bottom: auto`
			: `left: ${menu.left}px; top: auto; bottom: ${menu.edge}px`
	}
	return (
		<context-menu class={css.class}>
			<menu-target
				onContextMenu={(event) => {
					event.preventDefault()
					unfold(event.currentTarget)
				}}
				onClick={(event) => {
					if (props.trigger === `press`) unfold(event.currentTarget)
				}}
				onPointerDown={(event) => {
					if (event.pointerType !== `touch`) return
					const target = event.currentTarget
					clearTimeout(hold)
					hold = setTimeout(() => {
						unfold(target)
					}, HOLD)
				}}
				onPointerUp={() => {
					clearTimeout(hold)
				}}
				onPointerCancel={() => {
					clearTimeout(hold)
				}}
				onPointerLeave={() => {
					clearTimeout(hold)
				}}
			>
				{props.children}
			</menu-target>
			<dialog
				ref={(element) => {
					dialog = element
				}}
				data-side={getMenu().side}
				style={placement()}
				onClick={(event) => {
					if (event.target === event.currentTarget) fold()
				}}
				onClose={fold}
			>
				<menu>
					{props.items.map((item, index) => (
						<li key={index}>
							<button
								type="button"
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
