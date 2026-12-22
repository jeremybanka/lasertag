import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	onCommit,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import type {} from "@atom.io/spa/floating"
import { flip, offset, size } from "@floating-ui/dom"
import { atomFamily } from "atom.io"

import type { RovingOptions } from "../foundations/roving.ts"
import { roving } from "../foundations/roving.ts"
import type { Binding } from "../foundations/surface.ts"
import { narrow } from "../foundations/typeahead.ts"
import { SkyWindow } from "../SkyWindow.tsx"
import css from "./PickerInput.module.css"

/** A picker's list: whether it is out, what has been typed, which is lit. */
type PickerState = { open: boolean; query: string; index: number }

const pickerAtoms = atomFamily<PickerState, string>({
	key: `overlakeDeskPicker`,
	default: { open: false, query: ``, index: 0 },
})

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

/** The form picker itself: see `FormPicker`, which is what lets it hang. */
export function PickerInput(
	props: ForwardableProps<{
		name?: string
		label: string
		items: readonly string[]
		/** Which is chosen. */
		value: string
		onChange: (item: string) => void
		disabled?: boolean
	}>,
): SpaElement {
	const fieldId = useId()
	const getPicker = useGetter(pickerAtoms, fieldId)
	const setPicker = useSetter(pickerAtoms, fieldId)
	const dispose = useDisposal()

	const matches = (): string[] =>
		narrow(props.items, getPicker().query).slice(0, OFFERED)
	let list: HTMLElement | null = null
	let walked: Binding<RovingOptions> | undefined
	const walking = (): RovingOptions => ({
		surface: `desk`,
		mode: `active-descendant`,
		loop: true,
		items: () => [...(list?.querySelectorAll<HTMLElement>(`li`) ?? [])],
		active: () => getPicker().index,
		enabled: () => getPicker().open,
		onMove: (index) => {
			setPicker((now) => ({ ...now, index }))
		},
	})
	onCleanup(() => {
		walked?.dispose()
		dispose(pickerAtoms, fieldId)
	})
	onCommit(
		() => `${getPicker().open}/${getPicker().index}/${getPicker().query}`,
		() => {
			walked?.update(walking())
		},
	)
	const fold = (): void => {
		setPicker((now) => (now.open ? { open: false, query: ``, index: 0 } : now))
	}
	const take = (item: string | undefined): void => {
		if (item !== undefined) props.onChange(item)
		fold()
	}

	return (
		<picker-input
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
				disabled={props.disabled}
				aria-expanded={getPicker().open}
				spellcheck={false}
				autocomplete="off"
				aria-controls={`${fieldId}-list`}
				value={getPicker().open ? getPicker().query : props.value}
				placeholder={getPicker().open ? props.value : undefined}
				ref={(element) => {
					if (element !== null && walked === undefined) {
						walked = roving(element, walking())
					}
				}}
				onInput={(event) => {
					setPicker({
						open: true,
						query: event.currentTarget.value,
						index: 0,
					})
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
					if (!open) {
						// Enter goes in. Until then the arrows belong to the form.
						if (event.key !== `Enter`) return
						setPicker({ open: true, query: ``, index: 0 })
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
				id={`${fieldId}-list`}
				aria-label={props.label}
				ref={(element) => {
					list = element
				}}
				floating:reference={
					getPicker().open ? document.getElementById(fieldId) : null
				}
				floating:placement="bottom-start"
				floating:middleware={MIDDLEWARE}
			>
				<SkyWindow />
				{matches().map((item, index) => (
					<li
						key={item}
						role="option"
						aria-selected={index === getPicker().index}
						data-chosen={item === props.value ? `` : undefined}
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
		</picker-input>
	)
}
