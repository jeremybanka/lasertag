import type { Children, SpaElement } from "@atom.io/spa"
import { onMount } from "@atom.io/spa"

import { resetForm } from "./form-state.ts"
import { NoiseGrain } from "../../src/NoiseGrain.tsx"
import { SkyWindow } from "../../src/SkyWindow.tsx"
import css from "./FormSheet.module.css"

/** Up and down, under either hand or on the arrows. */
const MOVES: Record<string, -1 | 1> = {
	ArrowUp: -1,
	k: -1,
	w: -1,
	ArrowDown: 1,
	j: 1,
	s: 1,
}

/** A key or two, and what they are for. */
export type SheetKey = [keys: string, use: string]

/** The keys worth knowing before any other, and what each is for. */
const LEGEND: SheetKey[] = [
	[`tab`, `next`],
	[`w s`, `move`],
	[`a d`, `change`],
	[`enter`, `in`],
	[`esc`, `out`],
]

/**
 * A page of controls on the desk: a place like any other, with its name at
 * the top, its columns, and one line at the bottom that is not content: the
 * keys worth knowing. News is not said there. Whatever a row did, the row
 * says in its own remark.
 *
 * The controls are rows of a timetable, and the keys that move the cursor
 * down a list move it down the form: W and S, J and K, and the arrows go
 * from control to control. Inside a field that takes typing the letters are
 * letters, and only the arrows and Tab move on. A control that opens, like a
 * picker or a date, keeps the keys while it is open: Enter goes in and
 * Escape comes out, as they do for the places.
 *
 * `keys` is the line of keys at the bottom, for a sheet that has its own.
 */
export function FormSheet(props: {
	title: string
	keys?: SheetKey[]
	children?: Children
}): SpaElement {
	let sheet: HTMLElement | null = null
	onMount(() => {
		resetForm()
		sheet?.querySelector<HTMLElement>(`[data-stop]`)?.focus()
	})
	return (
		<form-sheet
			class={css.class}
			ref={(element) => {
				sheet = element
			}}
			onKeyDown={(event) => {
				if (event.defaultPrevented) return
				if (event.ctrlKey || event.metaKey || event.altKey) return
				const typing =
					event.target instanceof HTMLInputElement &&
					event.target.type === `text`
				if (typing && event.key.length === 1) return
				const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
				const step = MOVES[key]
				if (step === undefined) return
				// Only what is in view: a shut fold keeps its rows out of the way.
				const stops = [
					...event.currentTarget.querySelectorAll<HTMLElement>(
						`[data-stop]:not(:disabled)`,
					),
				].filter((stop) => stop.getClientRects().length > 0)
				const at = stops.indexOf(document.activeElement as HTMLElement)
				const next = stops[at + step]
				if (next === undefined) return
				event.preventDefault()
				next.focus()
			}}
		>
			<NoiseGrain />
			<header>
				<small>{props.title}</small>
			</header>
			<sheet-columns>{props.children}</sheet-columns>
			<footer>
				<SkyWindow />
				<sheet-keys>
					{(props.keys ?? LEGEND).map(([keys, use]) => (
						<span key={keys}>
							<kbd>{keys}</kbd>
							{use}
						</span>
					))}
				</sheet-keys>
			</footer>
		</form-sheet>
	)
}
