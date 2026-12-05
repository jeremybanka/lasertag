import type { SpaElement } from "@atom.io/spa"
import { useGetter, useId, useSetter } from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import { flip, offset, size } from "@floating-ui/dom"

import { formPickerAtoms, formTextAtoms } from "./form-state.ts"
import css from "./FormPicker.module.css"

/** How many matches the list shows at once. */
const OFFERED = 8

/** Under the field and as wide as it, or over it when there is no room under. */
const MIDDLEWARE = [
	offset(2),
	flip(),
	size({
		apply({ rects, elements }) {
			elements.floating.style.width = `${rects.reference.width}px`
		},
	}),
]

/**
 * A choice of one from many. On a phone a long list takes over the screen
 * and is scrolled with a thumb. At a desk the field is typed in: every
 * letter narrows the list, up and down move through what is left, and Enter
 * takes the lit one. The list hangs under the field and covers what is
 * there, because it is gone again in a moment.
 *
 * This is the desk's long list picker.
 */
export function FormPicker(props: {
	name: string
	label: string
	items: string[]
}): SpaElement {
	const fieldId = useId()
	const getChosen = useGetter(formTextAtoms, props.name)
	const setChosen = useSetter(formTextAtoms, props.name)
	const getPicker = useGetter(formPickerAtoms, props.name)
	const setPicker = useSetter(formPickerAtoms, props.name)

	const matches = (): string[] => {
		const query = getPicker().query.trim().toLowerCase()
		return props.items
			.filter((item) => item.toLowerCase().includes(query))
			.slice(0, OFFERED)
	}
	const fold = (): void => {
		setPicker((now) => (now.open ? { open: false, query: ``, index: 0 } : now))
	}
	const take = (item: string | undefined): void => {
		if (item !== undefined) setChosen(item)
		fold()
	}

	return (
		<form-picker
			class={css.class}
			data-open={getPicker().open ? `` : undefined}
		>
			<input
				type="text"
				role="combobox"
				id={fieldId}
				data-stop=""
				name={props.name}
				aria-label={props.label}
				aria-expanded={getPicker().open}
				spellcheck={false}
				autocomplete="off"
				value={getPicker().open ? getPicker().query : getChosen()}
				placeholder={getPicker().open ? getChosen() : undefined}
				onInput={(event) => {
					setPicker({ open: true, query: event.currentTarget.value, index: 0 })
				}}
				onClick={() => {
					setPicker((now) => (now.open ? now : { ...now, open: true }))
				}}
				onFocus={(event) => {
					// Typing replaces what is there: the first letter starts the search.
					event.currentTarget.select()
				}}
				onBlur={fold}
				onKeyDown={(event) => {
					const { open, index } = getPicker()
					const count = Math.max(matches().length, 1)
					if (!open) {
						// Enter goes in. Until then the arrows belong to the form.
						if (event.key !== `Enter`) return
						setPicker({ open: true, query: ``, index: 0 })
					} else if (event.key === `ArrowDown` || event.key === `ArrowUp`) {
						const step = event.key === `ArrowDown` ? 1 : -1
						setPicker((now) => ({
							...now,
							index: (index + step + count) % count,
						}))
					} else if (event.key === `Enter`) {
						take(matches()[index])
					} else if (event.key === `Escape`) {
						fold()
					} else {
						return
					}
					event.preventDefault()
				}}
			/>
			<ol
				role="listbox"
				aria-label={props.label}
				floating:reference={
					getPicker().open ? document.getElementById(fieldId) : null
				}
				floating:placement="bottom-start"
				floating:middleware={MIDDLEWARE}
			>
				{matches().map((item, index) => (
					<li
						key={item}
						role="option"
						aria-selected={index === getPicker().index}
						data-chosen={item === getChosen() ? `` : undefined}
						onMouseDown={(event) => {
							// Keep the focus in the field, so this is not a blur.
							event.preventDefault()
						}}
						onClick={() => {
							take(item)
						}}
					>
						{item}
					</li>
				))}
			</ol>
		</form-picker>
	)
}
