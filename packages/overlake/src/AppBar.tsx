import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./AppBar.module.css"
import { IconButton } from "./IconButton.tsx"
import type { IconName } from "./icons.ts"
import { appBarOpenAtoms } from "./state/disclosure.ts"

export type AppBarButton = {
	icon: IconName
	label: string
	disabled?: boolean
	onClick?: () => void
}

export type AppBarMenuItem = {
	label: string
	onClick?: () => void
}

/**
 * The application bar: a band along the bottom of the screen holding up to
 * four icon buttons for the page's most common actions. The ellipsis raises
 * the bar, which names each button and reveals a short menu of the rest. The
 * menu shows five items at most, so that it never has to scroll.
 *
 * This stands in for a menubar, a toolbar and a bottom sheet.
 */
export function AppBar(props: {
	buttons?: AppBarButton[]
	menu?: AppBarMenuItem[]
	name?: string
}): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const isOpen = useGetter(appBarOpenAtoms, key)
	const setOpen = useSetter(appBarOpenAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(appBarOpenAtoms, key)
		})
	}
	return (
		<app-bar class={css.class} data-open={isOpen() ? `` : undefined}>
			<header>
				<nav>
					{(props.buttons ?? []).slice(0, 4).map((button, index) => (
						<IconButton
							key={index}
							icon={button.icon}
							label={button.label}
							showLabel={isOpen()}
							disabled={button.disabled ?? false}
							onClick={() => {
								button.onClick?.()
							}}
						/>
					))}
				</nav>
				<button
					type="button"
					aria-label="More"
					aria-expanded={isOpen()}
					onClick={() => {
						setOpen((open) => !open)
					}}
				>
					<more-dots />
				</button>
			</header>
			<main>
				<menu inert={!isOpen()}>
					{(props.menu ?? []).slice(0, 5).map((item, index) => (
						<li key={index}>
							<button
								type="button"
								onClick={() => {
									setOpen(false)
									item.onClick?.()
								}}
							>
								{item.label}
							</button>
						</li>
					))}
				</menu>
			</main>
		</app-bar>
	)
}
