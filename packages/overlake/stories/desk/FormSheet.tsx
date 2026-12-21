import type { Children, SpaElement } from "@atom.io/spa"
import { onCommit, onMount, useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { resetForm, sheetPairAtom, sheetPivotAtom } from "./form-state.ts"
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
 * In a window too narrow for its columns the sheet folds: it shows as many
 * as fit, one in a phone's room and two from 44rem, and the titles of all
 * of them stand in a row at the top as a pivot's do. Nothing is cut by the
 * window's edge and nothing scrolls sideways. The keys still walk the
 * whole form: a step past the last control of the columns in view turns to
 * the next column, and so does Tab.
 *
 * `columns` is the title of each column, in order. `keys` is the line of
 * keys at the bottom, for a sheet that has its own. A phone has no such line:
 * every control on the sheet is one to touch.
 */
export function FormSheet(props: {
	title: string
	columns: string[]
	keys?: SheetKey[]
	children?: Children
}): SpaElement {
	/**
	 * Where there is room for two columns, the first of the two. The pair
	 * moves only when the turned-to column leaves it, so a column in view
	 * never jumps across to make way.
	 */
	let lead = 0
	const pairFor = (title: string): string[] => {
		const at = Math.max(0, props.columns.indexOf(title))
		if (at < lead) lead = at
		else if (at > lead + 1) lead = at - 1
		lead = Math.max(0, Math.min(lead, props.columns.length - 2))
		return props.columns.slice(lead, lead + 2)
	}
	// Before the columns are drawn, so a folded sheet arrives showing its first.
	setState(sheetPivotAtom, props.columns[0] ?? ``)
	setState(sheetPairAtom, pairFor(props.columns[0] ?? ``))
	const getPivot = useGetter(sheetPivotAtom)
	const setPivot = useSetter(sheetPivotAtom)
	const getPair = useGetter(sheetPairAtom)
	onCommit(
		() => getPivot(),
		(title) => {
			setState(sheetPairAtom, pairFor(title))
		},
	)
	let sheet: HTMLElement | null = null
	let nav: HTMLElement | null = null
	/** The stops that are in view: a shut fold or a folded column has none. */
	const stops = (): HTMLElement[] =>
		[
			...(sheet?.querySelectorAll<HTMLElement>(`[data-stop]:not(:disabled)`) ??
				[]),
		].filter((stop) => stop.getClientRects().length > 0)
	const folded = (): boolean => (nav?.getClientRects().length ?? 0) > 0
	/** Turn to a column and give the keys to its first control, or its last. */
	const turnTo = (title: string, end: `first` | `last` = `first`): void => {
		setPivot(title)
		requestAnimationFrame(() => {
			const column = sheet?.querySelector(`[data-title="${CSS.escape(title)}"]`)
			stops()
				.filter((stop) => column?.contains(stop) ?? true)
				.at(end === `first` ? 0 : -1)
				?.focus()
		})
	}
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
			onFocusIn={(event) => {
				// The column the keys are in is the one turned to, wherever it is.
				const title =
					event.target instanceof Element
						? event.target.closest<HTMLElement>(`[data-title]`)?.dataset[
								`title`
							]
						: undefined
				if (title !== undefined && title !== getState(sheetPivotAtom)) {
					setPivot(title)
				}
			}}
			onKeyDown={(event) => {
				if (event.defaultPrevented) return
				if (event.ctrlKey || event.metaKey || event.altKey) return
				// A figure takes digits, so on one the letters still walk the form.
				const typing =
					event.target instanceof HTMLInputElement &&
					event.target.type === `text` &&
					event.target.role !== `spinbutton`
				if (typing && event.key.length === 1) return
				const key = event.key.length === 1 ? event.key.toLowerCase() : event.key
				const tab = key === `Tab` ? (event.shiftKey ? -1 : 1) : undefined
				const step = MOVES[key] ?? tab
				if (step === undefined) return
				const inView = stops()
				const at = inView.indexOf(document.activeElement as HTMLElement)
				const next = at === -1 ? undefined : inView[at + step]
				if (next !== undefined) {
					// Tab goes on as the browser has it; the other keys are ours.
					if (tab !== undefined) return
					event.preventDefault()
					next.focus()
					return
				}
				// Past the end of a folded column is the next column.
				if (at === -1 || !folded()) return
				const beside = props.columns[props.columns.indexOf(getPivot()) + step]
				if (beside === undefined) return
				event.preventDefault()
				turnTo(beside, step > 0 ? `first` : `last`)
			}}
		>
			<NoiseGrain />
			<header>
				<small>{props.title}</small>
				<nav
					aria-label="Columns"
					ref={(element) => {
						nav = element
					}}
				>
					{props.columns.map((title) => (
						<button
							key={title}
							type="button"
							tabIndex={-1}
							aria-current={getPivot() === title}
							data-shown={getPair().includes(title) ? `` : undefined}
							onClick={() => {
								turnTo(title)
							}}
						>
							{title}
						</button>
					))}
				</nav>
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
