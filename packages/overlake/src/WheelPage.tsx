import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import { IconButton } from "./IconButton.tsx"
import css from "./WheelPage.module.css"

/**
 * The page a picker opens to choose with wheels: the whole screen, a small
 * heading, the wheels side by side, and a bar at the bottom with a tick that
 * keeps what the wheels say and a cross that leaves what was there before.
 *
 * Enter keeps and Escape leaves. Left and right go from wheel to wheel, and
 * the first wheel has the focus when the page opens.
 *
 * `DatePicker` and `TimePicker` are built on it, and so can any picker whose
 * choice is a few wheels turned together.
 */
export function WheelPage(props: {
	open: boolean
	heading: string
	label: string
	children: Children
	onKeep: () => void
	onLeave: () => void
}): SpaElement {
	let page: HTMLElement | null = null
	onCommit(
		() => props.open,
		(open) => {
			if (open) page?.querySelector(`ol`)?.focus({ preventScroll: true })
		},
	)
	return (
		<wheel-page
			class={css.class}
			role="dialog"
			aria-modal="true"
			aria-label={props.label}
			data-open={props.open ? `` : undefined}
			ref={(element) => {
				page = element
			}}
			onKeyDown={(event) => {
				if (event.key === `Enter`) props.onKeep()
				else if (event.key === `Escape`) props.onLeave()
				else if (event.key === `ArrowLeft` || event.key === `ArrowRight`) {
					const wheels = [...event.currentTarget.querySelectorAll(`ol`)]
					const at = wheels.findIndex((wheel) => wheel.matches(`:focus`))
					const next = at + (event.key === `ArrowRight` ? 1 : -1)
					wheels[next]?.focus({ preventScroll: true })
				} else return
				event.preventDefault()
			}}
		>
			<header>{props.heading}</header>
			<main>{props.children}</main>
			<footer>
				<IconButton icon="check" label="done" onClick={props.onKeep} />
				<IconButton icon="close" label="cancel" onClick={props.onLeave} />
			</footer>
		</wheel-page>
	)
}
