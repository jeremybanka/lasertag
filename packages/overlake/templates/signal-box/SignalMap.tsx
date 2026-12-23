import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter } from "@atom.io/spa"
import { getState } from "atom.io"
import type { Binding, DragOptions } from "overlake/foundations"
import { drag } from "overlake/foundations"

import { HOSTS, minuteOf } from "./data.ts"
import { mapSelector, ROWS } from "./map.ts"
import { pageSelector, turnToMoment } from "./page.ts"
import css from "./SignalMap.module.css"
import { signalFromAtom, SPAN } from "./state.ts"

/**
 * The whole of the log in a strip beside the page: time runs down it as it
 * does down the page, with a lane for each service, in the board's order. The
 * window on it is the page.
 *
 * A press goes to that moment, and the window, dragged, takes the page with
 * it. The strip is drawn to a round forty minutes, and the empty room at its
 * end fills in as requests come, so what is on it stays where it is.
 */
export function SignalMap(): SpaElement {
	const getMap = useGetter(mapSelector)
	const getFrom = useGetter(signalFromAtom)
	const getPage = useGetter(pageSelector)
	const share = (at: number): number => (at - getFrom()) / SPAN
	let dragged: Binding<DragOptions> | undefined
	let lanes: HTMLElement | null = null
	const goTo = (y: number, still: boolean): void => {
		if (lanes === null) return
		const box = lanes.getBoundingClientRect()
		const down = Math.max(0, Math.min(1, (y - box.top) / box.height))
		turnToMoment(getState(signalFromAtom) + down * SPAN, still)
	}
	const setDragging = (dragging: boolean): void => {
		lanes?.toggleAttribute(`data-dragging`, dragging)
	}
	onCleanup(() => {
		dragged?.dispose()
	})
	const window = (): { "--top": number; "--tall": number } => {
		const { rows } = getPage()
		const top = share(rows[0]?.at ?? getFrom())
		return { "--top": top, "--tall": share(rows.at(-1)?.at ?? 0) - top }
	}
	return (
		<signal-map
			class={css.class}
			role="scrollbar"
			aria-label="Map of the log"
			aria-orientation="vertical"
			aria-valuemin={0}
			aria-valuemax={getPage().count}
			aria-valuenow={getPage().index}
		>
			<small>{minuteOf(getFrom())}</small>
			<map-lanes
				ref={(element) => {
					if (element === lanes) return
					dragged?.dispose()
					lanes = element
					if (element === null) return
					dragged = drag(element, {
						surface: `desk`,
						axis: `both`,
						onStart: () => {
							setDragging(true)
						},
						onMove: (_, event) => {
							if (event !== undefined) goTo(event.clientY, true)
						},
						onEnd: () => {
							setDragging(false)
						},
						onCancel: () => {
							setDragging(false)
						},
					})
				}}
				onClick={(event) => {
					goTo(event.clientY, false)
				}}
			>
				<svg
					viewBox={`0 0 ${HOSTS.length} ${ROWS}`}
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path d={getMap().busy} />
					<path data-fault="warning" d={getMap().warnings} />
					<path data-fault="error" d={getMap().errors} />
				</svg>
				{getPage().rows.length === 0 ? null : <map-window style={window()} />}
			</map-lanes>
			<small>{minuteOf(getFrom() + SPAN)}</small>
		</signal-map>
	)
}
