import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit } from "@atom.io/spa"

import { answer } from "./foundations/keys.ts"
import type { LayerOptions } from "./foundations/layers.ts"
import { layer } from "./foundations/layers.ts"
import type { Binding } from "./foundations/surface.ts"
import { IconButton } from "./IconButton.tsx"
import css from "./PickerPage.module.css"
import { SkyWindow } from "./SkyWindow.tsx"

/**
 * The page a picker opens to choose on: the whole screen, a small heading,
 * what is being chosen with, and a bar at the bottom with a tick that keeps
 * what was chosen and a cross that leaves what was there before.
 *
 * It is modal: while it is open the page behind it is inert and does not
 * scroll. Enter keeps, except on the bar's buttons, which do what they say;
 * Escape, or the back button where the browser hears it, leaves. Left and
 * right go from wheel to wheel, and the first wheel, or the first check box,
 * has the focus when it opens.
 *
 * `DatePicker`, `TimePicker`, `TimeSpanPicker` and `RecurringDaysPicker` are
 * built on it, and so can any picker whose choice is made on a page.
 */
export function PickerPage(
	props: ForwardableProps<{
		open: boolean
		heading: string
		label: string
		/** `wheels` side by side, the default, or a `list` running down the page. */
		form?: `wheels` | `list`
		children: Children
		onKeep: () => void
		onLeave: () => void
	}>,
): SpaElement {
	let page: HTMLElement | null = null
	let layered: Binding<LayerOptions> | undefined
	const layering = (): LayerOptions => ({
		open: props.open,
		surface: `phone`,
		modal: true,
		// It covers the screen: there is nowhere outside it to press.
		outsidePress: false,
		onDismiss: () => {
			props.onLeave()
		},
	})
	onCleanup(() => {
		layered?.dispose()
	})
	onCommit(
		() => props.open,
		(open) => {
			layered?.update(layering())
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
				if (element !== null && layered === undefined) {
					layered = layer(element, layering())
				}
			}}
			onKeyDown={(event) => {
				if (answer(event, `phone`, event.target) === `confirm`) props.onKeep()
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
			<header>
				<SkyWindow />
				{props.heading}
			</header>
			<main data-form={props.form ?? `wheels`}>{props.children}</main>
			<footer>
				<IconButton icon="check" label="done" onClick={props.onKeep} />
				<IconButton icon="close" label="cancel" onClick={props.onLeave} />
			</footer>
		</picker-page>
	)
}
