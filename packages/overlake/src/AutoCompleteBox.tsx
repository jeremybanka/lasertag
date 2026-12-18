import type { ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./AutoCompleteBox.module.css"
import { NoiseGrain } from "./NoiseGrain.tsx"
import type { AutoCompleteFilter } from "./state/auto-complete.ts"
import { autoCompleteAtoms, suggest } from "./state/auto-complete.ts"

/**
 * A text box that offers to finish what is being typed. As the letters go in,
 * the items that match drop down under the field in the field's own colors, and
 * a touch on one fills the field with it. Down and up light one, Enter takes
 * it, Escape puts them away.
 *
 * It never insists: what is typed stays what is typed until a suggestion is
 * taken. `filter` says how an item matches (`starts`, the default, matches
 * the beginning; `contains` anywhere; `words` the beginning of any word),
 * and `limit` how many are offered at once.
 *
 * This is the library's combobox. What has been typed is kept in
 * `autoCompleteAtoms` under `name`, if the box has one.
 */
export function AutoCompleteBox(
	props: ForwardableProps<{
		items: readonly string[]
		header?: string
		name?: string
		placeholder?: string
		defaultValue?: string
		filter?: AutoCompleteFilter
		limit?: number
		disabled?: boolean
		onInput?: (value: string) => void
		onPick?: (item: string) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const listId = `${ownId}-suggestions`
	const getBox = useGetter(autoCompleteAtoms, key)
	const setBox = useSetter(autoCompleteAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(autoCompleteAtoms, key)
		})
	}
	if (props.defaultValue !== undefined && getBox().text === ``) {
		setBox((now) => ({ ...now, text: props.defaultValue ?? `` }))
	}
	let field: HTMLInputElement | null = null

	const offered = (): string[] =>
		suggest(
			props.items,
			getBox().text,
			props.filter ?? `starts`,
			props.limit ?? 6,
		)
	const showing = (): boolean => getBox().open && offered().length > 0
	const optionId = (index: number): string => `${listId}-${index}`

	const take = (item: string): void => {
		if (field) field.value = item
		setBox({ text: item, open: false, active: -1 })
		props.onInput?.(item)
		props.onPick?.(item)
	}
	const close = (): void => {
		setBox((now) =>
			now.open || now.active !== -1 ? { ...now, open: false, active: -1 } : now,
		)
	}

	return (
		<auto-complete-box
			class={css.class}
			data-open={showing() ? `` : undefined}
			data-disabled={props.disabled ? `` : undefined}
		>
			<label>
				{props.header ? <span>{props.header}</span> : null}
				<box-field>
					<NoiseGrain />
					<input
						type="text"
						role="combobox"
						autocomplete="off"
						spellcheck={false}
						aria-autocomplete="list"
						aria-controls={listId}
						aria-expanded={showing()}
						aria-activedescendant={
							showing() && getBox().active !== -1
								? optionId(getBox().active)
								: undefined
						}
						name={props.name}
						defaultValue={props.defaultValue}
						placeholder={props.placeholder}
						disabled={props.disabled}
						ref={(element) => {
							field = element
						}}
						onInput={(event) => {
							const text = event.currentTarget.value
							setBox({ text, open: true, active: -1 })
							props.onInput?.(text)
						}}
						onBlur={close}
						onKeyDown={(event) => {
							const count = offered().length
							const now = getBox()
							switch (event.key) {
								case `ArrowDown`:
								case `ArrowUp`: {
									if (count === 0) return
									const way = event.key === `ArrowDown` ? 1 : -1
									const from = now.open ? now.active : -1
									// Past either end, the light goes back to the field.
									let active = from + way
									if (active >= count) active = -1
									if (active < -1) active = count - 1
									setBox({ ...now, open: true, active })
									break
								}
								case `Enter`: {
									const item = offered()[now.active]
									if (!showing() || item === undefined) return
									take(item)
									break
								}
								case `Escape`:
									if (!showing()) return
									close()
									break
								default:
									return
							}
							event.preventDefault()
						}}
					/>
				</box-field>
			</label>
			<ul role="listbox" id={listId} aria-label={props.header ?? `Suggestions`}>
				{offered().map((item, index) => (
					<li
						key={item}
						id={optionId(index)}
						role="option"
						aria-selected={getBox().active === index}
						onPointerDown={(event) => {
							// Keep the focus in the field while the item is taken.
							event.preventDefault()
						}}
						onClick={() => {
							take(item)
						}}
					>
						{item}
					</li>
				))}
			</ul>
		</auto-complete-box>
	)
}
