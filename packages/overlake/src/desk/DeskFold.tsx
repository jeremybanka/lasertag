import type { Children, ForwardableProps, SpaElement } from "@atom.io/spa"
import {
	onCleanup,
	useDisposal,
	useGetter,
	useId,
	useSetter,
} from "@atom.io/spa"
import { atomFamily } from "atom.io"

import { sideways } from "../foundations/keys.ts"
import css from "./DeskFold.module.css"

/** Whether a fold is open. */
const foldAtoms = atomFamily<boolean, string>({
	key: `overlakeDeskFold`,
	default: false,
})

/**
 * The expander at a desk: a row of the timetable that has more rows filed
 * under it. Its heading is one row tall and says what is inside while it is
 * shut. Open, its rows hang from a rule at the left, on the same tracks as
 * every other row in the column, so the controls in them still line up.
 *
 * Enter, Space or a click turns it over. Right opens it and left shuts it,
 * as they set a switch, and the heading prints the key that does it.
 */
export function DeskFold(
	props: ForwardableProps<{
		header: string
		detail?: string
		/** Whether it is open to begin with. */
		open?: boolean
		children?: Children
	}>,
): SpaElement {
	const bodyId = useId()
	const isOpen = useGetter(foldAtoms, bodyId)
	const setOpen = useSetter(foldAtoms, bodyId)
	const dispose = useDisposal()
	setOpen(props.open ?? false)
	onCleanup(() => {
		dispose(foldAtoms, bodyId)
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
					// Shut to the left and open to the right.
					const way = sideways(event, `desk`)
					if (way === undefined) return
					event.preventDefault()
					setOpen(way === 1)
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
