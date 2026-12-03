import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./ListPicker.module.css"
import { listPickerAtoms, pickListItem } from "./state/list-picker.ts"

/**
 * A choice of one from a few. Folded, it is a slab showing the chosen item.
 * Touched, it unfolds in place and pushes the page down, rather than floating
 * a menu over it. Keep it to five items or so.
 *
 * This is the library's select.
 */
export function ListPicker(props: {
	items: string[]
	header?: string
	name?: string
	disabled?: boolean
	onChange?: (item: string, index: number) => void
}): SpaElement {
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
	return (
		<list-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
			style={`--items: ${props.items.length}; --selected: ${getPicker().index}`}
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
