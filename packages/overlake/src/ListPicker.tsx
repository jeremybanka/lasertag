import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import type { LayerOptions } from "./foundations/layers.ts"
import { layer } from "./foundations/layers.ts"
import type { RovingOptions } from "./foundations/roving.ts"
import { roving } from "./foundations/roving.ts"
import type { Binding } from "./foundations/surface.ts"
import css from "./ListPicker.module.css"
import { SkyWindow } from "./SkyWindow.tsx"
import { IconButton } from "./IconButton.tsx"
import { NoiseGrain } from "./NoiseGrain.tsx"
import { PickerField } from "./PickerField.tsx"
import { listPickerAtoms, pickListItem } from "./state/list-picker.ts"
import { tilt } from "./tilt.ts"

/** How many items a picker unfolds in place before it opens a page instead. */
const IN_PLACE = 5

/**
 * A choice of one. Folded, it is a slab showing the chosen item.
 *
 * With a few items, touched, it unfolds in place and pushes the page down,
 * rather than floating a menu over it. With more than five it opens a page
 * of its own instead: the whole screen, headed `choose` and the picker's
 * header, with the items in large type and the chosen one in the accent
 * color. The page is modal. A touch on an item takes it and goes back;
 * Escape, or the back button, goes back with nothing changed. The arrows,
 * Home and End walk the items, and typing an item's first letters goes to
 * it. `mode` says which, if the count should not decide.
 *
 * This is the library's select.
 */
export function ListPicker(
	props: ForwardableProps<{
		items: string[]
		header?: string
		name?: string
		disabled?: boolean
		mode?: `in-place` | `page`
		pageHeader?: string
		onChange?: (item: string, index: number) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getPicker = useGetter(listPickerAtoms, key)
	const setPicker = useSetter(listPickerAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(listPickerAtoms, key)
		})
	}
	const announce = (index: number): void => {
		const item = props.items[index]
		if (item !== undefined) props.onChange?.(item, index)
	}
	const step = (delta: number): void => {
		const now = getPicker()
		const last = props.items.length - 1
		const index = Math.min(Math.max(now.index + delta, 0), last)
		if (index === now.index) return
		setPicker({ open: now.open, index })
		announce(index)
	}
	const fold = (): void => {
		setPicker((now) => (now.open ? { ...now, open: false } : now))
	}
	const paged = (): boolean =>
		props.mode === undefined
			? props.items.length > IN_PLACE
			: props.mode === `page`
	const take = (index: number): void => {
		const changed = getPicker().index !== index
		setPicker(pickListItem(index))
		if (changed) announce(index)
	}

	let list: HTMLElement | null = null
	let layered: Binding<LayerOptions> | undefined
	let walked: Binding<RovingOptions> | undefined
	const layering = (): LayerOptions => ({
		open: paged() && getPicker().open,
		surface: `phone`,
		modal: true,
		outsidePress: false,
		onDismiss: fold,
	})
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
		layered?.dispose()
		walked?.dispose()
	})
	onCommit(
		() => paged() && getPicker().open,
		(open) => {
			layered?.update(layering())
			if (!open) return
			const chosen = list?.querySelector<HTMLElement>(`[aria-selected="true"]`)
			chosen?.scrollIntoView({ block: `center` })
			chosen?.focus({ preventScroll: true })
			walked?.update(walking())
		},
	)

	if (paged()) {
		return (
			<list-picker
				class={css.class}
				data-mode="page"
				data-open={getPicker().open ? `` : undefined}
				data-disabled={props.disabled ? `` : undefined}
			>
				<PickerField
					header={props.header}
					text={props.items[getPicker().index] ?? ``}
					open={getPicker().open}
					disabled={props.disabled}
					opens="listbox"
					onOpen={() => {
						setPicker((now) => ({ ...now, open: true }))
					}}
				/>
				<list-page
					role="dialog"
					aria-modal="true"
					aria-label={props.pageHeader ?? `Choose ${props.header ?? `an item`}`}
					ref={(element) => {
						if (element !== null && layered === undefined) {
							layered = layer(element, layering())
						}
					}}
					onKeyDown={(event) => {
						if (event.key !== `Enter` && event.key !== ` `) return
						const at = options().findIndex((item) => item.matches(`:focus`))
						// On the cancel button, the key is the button's.
						if (at === -1) return
						take(at)
						event.preventDefault()
					}}
				>
					<header>
						<SkyWindow />
						<span>
							{(
								props.pageHeader ?? `choose ${props.header ?? `an item`}`
							).toLowerCase()}
						</span>
						<page-leave>
							<IconButton icon="close" label="cancel" onClick={fold} />
						</page-leave>
					</header>
					<main>
						<ol
							role="listbox"
							aria-label={props.header}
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
									aria-selected={getPicker().index === index}
									onClick={() => {
										take(index)
									}}
									{...tilt}
								>
									{item}
								</li>
							))}
						</ol>
					</main>
				</list-page>
			</list-picker>
		)
	}

	return (
		<list-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
			style={{
				"--items": props.items.length,
				"--selected": getPicker().index,
			}}
		>
			{props.header ? <small>{props.header}</small> : null}
			<ul
				role="listbox"
				tabIndex={props.disabled ? -1 : 0}
				aria-label={props.header}
				aria-expanded={getPicker().open}
				aria-disabled={props.disabled}
				onBlur={fold}
				onKeyDown={(event) => {
					if (props.disabled) return
					switch (event.key) {
						case `ArrowDown`:
							event.preventDefault()
							step(1)
							break
						case `ArrowUp`:
							event.preventDefault()
							step(-1)
							break
						case `Enter`:
						case ` `:
							event.preventDefault()
							setPicker((now) => ({ ...now, open: !now.open }))
							break
						case `Escape`:
							fold()
							break
						default:
					}
				}}
			>
				<NoiseGrain />
				{props.items.map((item, index) => (
					<li
						key={index}
						role="option"
						aria-selected={getPicker().index === index}
						onClick={() => {
							if (props.disabled) return
							if (!getPicker().open) {
								setPicker((now) => ({ ...now, open: true }))
								return
							}
							const changed = getPicker().index !== index
							setPicker(pickListItem(index))
							if (changed) announce(index)
						}}
					>
						{item}
					</li>
				))}
			</ul>
		</list-picker>
	)
}
