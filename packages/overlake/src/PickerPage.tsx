import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit } from "@atom.io/spa"

import { IconButton } from "./IconButton.tsx"
import css from "./PickerPage.module.css"

/**
 * The page a picker opens to choose on: the whole screen, a small heading,
 * what is being chosen with, and a bar at the bottom with a tick that keeps
 * what was chosen and a cross that leaves what was there before.
 *
 * Enter keeps and Escape leaves. Left and right go from wheel to wheel, and
 * the first wheel, or the first check box, has the focus when it opens.
 *
 * `DatePicker`, `TimePicker`, `TimeSpanPicker` and `RecurringDaysPicker` are
 * built on it, and so can any picker whose choice is made on a page.
 */
export function PickerPage(props: {
	open: boolean
	heading: string
	label: string
	/** `wheels` side by side, the default, or a `list` running down the page. */
	form?: `wheels` | `list`
	children: Children
	onKeep: () => void
	onLeave: () => void
}): SpaElement {
	let page: HTMLElement | null = null
	onCommit(
		() => props.open,
		(open) => {
			if (!open) return
			page
				?.querySelector<HTMLElement>(`main :is(ol[tabindex], input)`)
				?.focus({ preventScroll: true })
		},
	)
	return (
		<picker-page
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
					const wheels = [
						...event.currentTarget.querySelectorAll<HTMLElement>(
							`ol[tabindex]`,
						),
					]
					const at = wheels.findIndex((wheel) => wheel.matches(`:focus`))
					const next = at + (event.key === `ArrowRight` ? 1 : -1)
					wheels[next]?.focus({ preventScroll: true })
				} else return
				event.preventDefault()
			}}
		>
			<header>{props.heading}</header>
			<main data-form={props.form ?? `wheels`}>{props.children}</main>
			<footer>
				<IconButton icon="check" label="done" onClick={props.onKeep} />
				<IconButton icon="close" label="cancel" onClick={props.onLeave} />
			</footer>
		</picker-page>
	)
}
