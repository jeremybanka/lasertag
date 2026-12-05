import type { Children, SpaElement } from "@atom.io/spa"
import { onMount, useGetter, useId, useSetter } from "@atom.io/spa"

import css from "./DeskFold.module.css"
import { deskFoldAtoms } from "./list-state.ts"

/** Shut to the left and open to the right, under either hand or the arrows. */
const SETS: Record<string, boolean> = {
	ArrowLeft: false,
	h: false,
	a: false,
	ArrowRight: true,
	l: true,
	d: true,
}

/**
 * The expander at a desk: a row of the timetable that has more rows filed
 * under it. Its heading is one row tall and says what is inside while it is
 * shut. Open, its rows hang from a rule at the left, on the same tracks as
 * every other row in the column, so the controls in them still line up.
 *
 * Enter, Space or a click turns it over. Right opens it and left shuts it,
 * as they set a switch, and the heading prints the key that does it.
 */
export function DeskFold(props: {
	name: string
	header: string
	detail?: string
	open?: boolean
	children?: Children
}): SpaElement {
	const isOpen = useGetter(deskFoldAtoms, props.name)
	const setOpen = useSetter(deskFoldAtoms, props.name)
	const bodyId = useId()
	onMount(() => {
		setOpen(props.open ?? false)
	})
	return (
		<desk-fold class={css.class} data-open={isOpen() ? `` : undefined}>
			<button
				type="button"
				data-stop=""
				aria-expanded={isOpen()}
				aria-controls={bodyId}
				onClick={() => {
					setOpen((now) => !now)
				}}
				onKeyDown={(event) => {
					if (event.ctrlKey || event.metaKey || event.altKey) return
					const key =
						event.key.length === 1 ? event.key.toLowerCase() : event.key
					const set = SETS[key]
					if (set === undefined) return
					event.preventDefault()
					setOpen(set)
				}}
			>
				<strong>{props.header}</strong>
				<small>{props.detail}</small>
				<span>
					<kbd>{isOpen() ? `a` : `d`}</kbd>
					{isOpen() ? `shut` : `open`}
				</span>
			</button>
			<fold-body id={bodyId} role="group" aria-label={props.header}>
				{props.children}
			</fold-body>
		</desk-fold>
	)
}
