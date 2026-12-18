import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit } from "@atom.io/spa"

import type { RovingOptions } from "./foundations/roving.ts"
import { roving } from "./foundations/roving.ts"
import type { Binding } from "./foundations/surface.ts"
import css from "./PickerOptions.module.css"
import { tilt } from "./tilt.ts"

/**
 * The items a `ListPicker`, or a jump list of words, sets down its sheet. The chosen one is in view and
 * has the focus when the sheet opens, and the focus is the cursor from there:
 * the arrows, Home, End and an item's first letters move it, and Enter or a
 * touch takes the item.
 */
export function PickerOptions(props: {
	items: string[]
	label: string | undefined
	open: boolean
	chosen: number
	onTake: (index: number) => void
}): SpaElement {
	let list: HTMLElement | null = null
	let walked: Binding<RovingOptions> | undefined
	const options = (): HTMLElement[] => [
		...(list?.querySelectorAll<HTMLElement>(`:scope > li`) ?? []),
	]
	const walking = (): RovingOptions => ({
		surface: `phone`,
		items: options,
		active: () =>
			options().findIndex((item) => item === document.activeElement),
		// The focus is the cursor: moving it is all there is to do.
		onMove: () => {},
		label: (item) => item.textContent ?? undefined,
	})
	onCleanup(() => {
		walked?.dispose()
	})
	onCommit(
		() => props.open,
		(open) => {
			if (!open) return
			const chosen = list?.querySelector<HTMLElement>(`[aria-selected="true"]`)
			chosen?.scrollIntoView({ block: `center` })
			chosen?.focus({ preventScroll: true })
			walked?.update(walking())
		},
	)
	return (
		<picker-options
			class={css.class}
			data-open={props.open ? `` : undefined}
			onKeyDown={(event) => {
				if (event.key !== `Enter` && event.key !== ` `) return
				const at = options().findIndex((item) => item.matches(`:focus`))
				if (at === -1) return
				props.onTake(at)
				event.preventDefault()
			}}
		>
			<ol
				role="listbox"
				aria-label={props.label}
				ref={(element) => {
					list = element
					if (element !== null && walked === undefined) {
						walked = roving(element, walking())
					}
				}}
			>
				{props.items.map((item, index) => (
					<li
						key={index}
						role="option"
						tabIndex={-1}
						style={{ "--order": index + 1 }}
						aria-selected={props.chosen === index}
						onClick={() => {
							props.onTake(index)
						}}
						{...tilt}
					>
						{item}
					</li>
				))}
			</ol>
		</picker-options>
	)
}
