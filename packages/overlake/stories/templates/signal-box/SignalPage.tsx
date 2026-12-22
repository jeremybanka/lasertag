import type { SpaElement } from "@atom.io/spa"
import { onCleanup, onCommit, useGetter } from "@atom.io/spa"

import { drawRows } from "../../../src/desk/record-list.ts"
import type { Binding, DragOptions } from "../../../src/foundations/index.ts"
import {
	DESK_WHEEL,
	drag,
	settled,
	WheelReader,
	wheelTravel,
} from "../../../src/foundations/index.ts"
import { rowEvents } from "../kit/row-events.ts"
import type { Signal } from "./signal-data.ts"
import {
	pageGone,
	pageSelector,
	reveal,
	setRoom,
	signalFollowAtom,
	signalList,
	signalPageAtom,
	turnPage,
	turnToNewest,
} from "./signal-state.ts"
import { secondOf } from "./signal-time.ts"
import css from "./SignalPage.module.css"
import { SignalRow } from "./SignalRow.tsx"

/** How far a finger carries the page before letting go of it turns it. */
const CARRIED = 0.2

const draw = drawRows(SignalRow, (signal: Signal) => ({ signal }))

/**
 * The log, a page at a time, under its column names.
 *
 * It is written as a logbook is: downwards, and what is written stays where it
 * is. A request that comes goes on the next empty line of the page. When the
 * page is full it stands still, for as long as it is being read, and says how
 * many are new. Then it is turned: the whole of it is sent up and out of view,
 * with the next behind it, and going back it is sent down. There is nothing to
 * scroll, and nothing ever moves but a page that is turned.
 *
 * A page is as many lines as there is room for. The keys, the wheel and a
 * finger turn it, and so does the cursor, going past either end of it.
 */
export function SignalPage(): SpaElement {
	const getPage = useGetter(pageSelector)
	const getTurn = useGetter(signalPageAtom)
	const getCursor = useGetter(signalList.cursor)
	const getFollow = useGetter(signalFollowAtom)
	const events = rowEvents(signalList, { reveal })
	const wheel = new WheelReader(DESK_WHEEL)
	let view: HTMLElement | null = null
	let dragged: Binding<DragOptions> | undefined

	const measure = (): void => {
		const row = view?.querySelector(`signal-row`)
		if (view === null || !row) return
		const height = Number.parseFloat(getComputedStyle(row).height)
		if (height > 0) setRoom(Math.floor(view.clientHeight / height))
	}
	const sizes = new ResizeObserver(measure)
	const carry = (by: number): void => {
		view?.style.setProperty(`--carried`, `${by}px`)
	}
	const attach = (element: HTMLElement | null): void => {
		events.attach(element)
		if (element === view) return
		sizes.disconnect()
		dragged?.dispose()
		view = element
		if (element === null) return
		sizes.observe(element)
		dragged = drag(element, {
			surface: `phone`,
			axis: `y`,
			enabled: () => matchMedia(`(pointer: coarse)`).matches,
			onMove: ({ dy }) => {
				carry(dy)
			},
			onEnd: ({ dy, flick }) => {
				const far = Math.abs(dy) > element.clientHeight * CARRIED
				const { index } = getPage()
				const way = (flick || dy) < 0 ? 1 : -1
				if (flick !== 0 || far) turnPage(way)
				// It goes on from where the finger left it, or back if there is none.
				if (getPage().index === index) carry(0)
			},
			onCancel: () => {
				carry(0)
			},
		})
	}
	onCleanup(() => {
		sizes.disconnect()
		dragged?.dispose()
		wheel.reset()
	})
	onCommit(
		() => getTurn().leaving,
		(leaving) => {
			if (leaving === undefined) {
				carry(0)
				return
			}
			const page = view?.querySelector(`signal-page[data-state="out"]`)
			if (!page) return
			let current = true
			void settled(page, { subtree: false }).then(() => {
				if (current) pageGone()
			})
			return () => {
				current = false
			}
		},
	)

	const pages = (): {
		from: number
		rows: readonly Signal[]
		state: `in` | `out`
	}[] => {
		const { leaving } = getTurn()
		const { rows } = getPage()
		const from = rows[0]?.at ?? 0
		return [
			...(leaving === undefined || leaving.from === from
				? []
				: [{ ...leaving, state: `out` as const }]),
			{ from, rows, state: `in` as const },
		]
	}
	const said = (): string => {
		const { rows } = getPage()
		const first = rows[0]
		const last = rows.at(-1)
		if (first === undefined || last === undefined) return ``
		return `${secondOf(first.at)} – ${secondOf(last.at)}`
	}

	return (
		<signal-list class={css.class}>
			<page-names aria-hidden="true">
				<span>time</span>
				<span>code</span>
				<span data-of="method">method</span>
				<span data-of="host">host</span>
				<span>path</span>
				<span data-of="latency">took</span>
				<span data-of="region">at</span>
			</page-names>
			<page-view
				ref={attach}
				data-way={getTurn().way}
				onPointerMove={events.onPointerMove}
				onClick={events.onClick}
				onWheel={(event) => {
					const { delta, sideways } = wheelTravel(event)
					if (sideways || event.ctrlKey) return
					wheel.hear(event)
					wheel.step(delta, turnPage)
				}}
			>
				{pages().map(({ from, rows, state }) => (
					<signal-page
						key={from}
						role="listbox"
						aria-label={`Requests, ${said()}`}
						aria-activedescendant={
							state === `out` || getCursor().id === undefined
								? undefined
								: `signal-${getCursor().id}`
						}
						data-state={state}
						inert={state === `out`}
					>
						{rows.map(draw)}
					</signal-page>
				))}
				{getPage().count === 0 ? (
					<p>No request matches. Take a filter off, or change the query.</p>
				) : null}
			</page-view>
			<page-foot>
				<span>{said()}</span>
				{getPage().fresh > 0 && !getFollow() ? (
					<button type="button" tabIndex={-1} onClick={turnToNewest}>
						{`${getPage().fresh} new`}
					</button>
				) : null}
			</page-foot>
		</signal-list>
	)
}
