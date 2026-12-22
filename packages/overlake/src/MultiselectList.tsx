import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"

import css from "./MultiselectList.module.css"
import {
	multiselectAtoms,
	setSelecting,
	toggleSelected,
} from "./state/multiselect.ts"
import { tilt } from "./tilt.ts"

/** One row of a `MultiselectList`. */
export type MultiselectItem = {
	id: string
	primary: string
	secondary?: string
	leading?: Children
}

/**
 * A list whose rows can be checked, so that several can be acted on at once.
 *
 * A touch on a row opens it. A touch on a row's left edge checks it instead,
 * and with that every row brings out a check box, sliding over to make room.
 * While they are out a touch anywhere on a row checks or unchecks it, and
 * unchecking the last one, or Escape, puts them away. Bring them out with
 * nothing checked by setting `multiselectAtoms` with `setSelecting(true)`,
 * as an application bar's select button does.
 *
 * With the keys, each row's check box is its own stop: Space checks it.
 */
export function MultiselectList(
	props: ForwardableProps<{
		items: MultiselectItem[]
		label: string
		name?: string
		onOpen?: (id: string) => void
		onSelectionChange?: (ids: string[]) => void
	}>,
): SpaElement {
	const ownId = useId()
	const key = props.name ?? ownId
	const getList = useGetter(multiselectAtoms, key)
	const setList = useSetter(multiselectAtoms, key)
	const dispose = useDisposal()
	if (props.name === undefined) {
		onCleanup(() => {
			dispose(multiselectAtoms, key)
		})
	}
	const toggle = (id: string): void => {
		setList(toggleSelected(id))
		props.onSelectionChange?.(getList().selected)
	}
	const checked = (id: string): boolean => getList().selected.includes(id)

	return (
		<multiselect-list
			class={css.class}
			data-selecting={getList().selecting ? `` : undefined}
			onKeyDown={(event) => {
				if (event.key !== `Escape` || !getList().selecting) return
				event.preventDefault()
				setList(setSelecting(false))
				props.onSelectionChange?.([])
			}}
		>
			<ul aria-label={props.label}>
				{props.items.map((item) => (
					<li key={item.id} data-checked={checked(item.id) ? `` : undefined}>
						<input
							type="checkbox"
							aria-label={`Select ${item.primary}`}
							checked={checked(item.id)}
							onChange={() => {
								toggle(item.id)
							}}
						/>
						<check-mark />
						<button
							type="button"
							data-content=""
							tabIndex={getList().selecting ? -1 : 0}
							onClick={() => {
								if (getList().selecting) toggle(item.id)
								else props.onOpen?.(item.id)
							}}
							{...tilt}
						>
							{item.leading ? <row-art>{item.leading}</row-art> : null}
							<row-text>
								<strong>{item.primary}</strong>
								{item.secondary ? <small>{item.secondary}</small> : null}
							</row-text>
						</button>
					</li>
				))}
			</ul>
		</multiselect-list>
	)
}
