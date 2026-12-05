import type { SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./ListPicker.module.css"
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
 * color. A touch on an item takes it and goes back; Escape goes back with
 * nothing changed. `mode` says which, if the count should not decide.
 *
 * This is the library's select.
 */
export function ListPicker(props: {
	items: string[]
	header?: string
	name?: string
	disabled?: boolean
	mode?: `in-place` | `page`
	pageHeader?: string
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
	const paged = (): boolean =>
		props.mode === undefined
			? props.items.length > IN_PLACE
			: props.mode === `page`
	const take = (index: number): void => {
		const changed = getPicker().index !== index
		setPicker(pickListItem(index))
		if (changed) announce(index)
	}

	let field: HTMLButtonElement | null = null
	let list: HTMLElement | null = null
	onCommit(
		() => paged() && getPicker().open,
		(open, was) => {
			if (open) {
				const chosen = list?.querySelector<HTMLElement>(
					`[aria-selected="true"]`,
				)
				chosen?.scrollIntoView({ block: `center` })
				chosen?.focus({ preventScroll: true })
			} else if (was) field?.focus({ preventScroll: true })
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
				{props.header ? <small>{props.header}</small> : null}
				<button
					type="button"
					aria-haspopup="listbox"
					aria-expanded={getPicker().open}
					disabled={props.disabled}
					ref={(element) => {
						field = element
					}}
					onClick={() => {
						setPicker((now) => ({ ...now, open: true }))
					}}
				>
					{props.items[getPicker().index] ?? ``}
				</button>
				<list-page
					role="dialog"
					aria-modal="true"
					aria-label={props.pageHeader ?? `Choose ${props.header ?? `an item`}`}
					onKeyDown={(event) => {
						const items = [
							...event.currentTarget.querySelectorAll<HTMLElement>(`li`),
						]
						const at = items.findIndex((item) => item.matches(`:focus`))
						if (event.key === `Escape`) fold()
						else if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
							const way = event.key === `ArrowDown` ? 1 : -1
							const next = Math.min(Math.max(at + way, 0), items.length - 1)
							items[next]?.focus()
						} else if (event.key === `Home`) items[0]?.focus()
						else if (event.key === `End`) items.at(-1)?.focus()
						else if (event.key === `Enter` || event.key === ` `) {
							if (at !== -1) take(at)
						} else return
						event.preventDefault()
					}}
				>
					<header>
						{(
							props.pageHeader ?? `choose ${props.header ?? `an item`}`
						).toLowerCase()}
					</header>
					<main>
						<ol
							role="listbox"
							aria-label={props.header}
							ref={(element) => {
								list = element
							}}
						>
							{props.items.map((item, index) => (
								<li
									key={index}
									role="option"
									tabIndex={-1}
									style={`--order: ${index + 1}`}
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
