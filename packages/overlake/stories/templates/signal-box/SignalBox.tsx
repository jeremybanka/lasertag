import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { direction, keyOf, turn } from "../../../src/foundations/index.ts"
import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameAct, FrameKey } from "../kit/TemplateFrame.tsx"
import { TemplateFrame } from "../kit/TemplateFrame.tsx"
import { LOG_END } from "./signal-data.ts"
import { SignalDetail } from "./SignalDetail.tsx"
import { SignalLog } from "./SignalLog.tsx"
import {
	arrive,
	clearFilters,
	FACET_NAMES,
	FACETS,
	resetSignals,
	setFacet,
	shownSignalsSelector,
	signalCursorAtom,
	signalLiveAtom,
	signalLogAtom,
	signalOpenAtom,
	signalQueryAtom,
	signalViewAtom,
	stepCursor,
	turnView,
	VIEW_NAMES,
	viewFiltersSelector,
} from "./signal-state.ts"

/** How often a request arrives while the log is live, on average. */
const ARRIVAL = 700

/**
 * Signal box: a log of requests, to watch live and to search back through.
 *
 * Based on OpenStatus's open-source "infinite" data table (a live log of
 * requests with facets beside it, a histogram over it and a request opened
 * in a sheet), with the queries of Grafana's log explorer. Their behavior,
 * drawn in Overlake: the facets are a line of words, a saved view is a
 * pivot header, the query is typed in the bar, and an open request is a
 * column of its own beside the log rather than a sheet over it.
 *
 * - Saved views across the top: q and e turn through them.
 * - The filters under them, each a word to press; the log and the
 *   histogram follow them at once.
 * - `/` opens the query in the bar: `status:5xx host:api latency:>800`.
 * - j and k (or the arrows) move the cursor, Enter opens it beside the
 *   log, Escape closes it. In a phone's room it takes the log's place.
 * - l pauses the log and starts it again.
 */
export function SignalBox(props: { live?: boolean }): SpaElement {
	resetSignals(1500, props.live ? Date.now() : LOG_END)
	setState(signalLiveAtom, props.live ?? false)

	const getView = useGetter(signalViewAtom)
	const setView = useSetter(signalViewAtom)
	const getFilters = useGetter(viewFiltersSelector)
	const getQuery = useGetter(signalQueryAtom)
	const setQuery = useSetter(signalQueryAtom)
	const getShown = useGetter(shownSignalsSelector)
	const getLog = useGetter(signalLogAtom)
	const getOpen = useGetter(signalOpenAtom)
	const setOpen = useSetter(signalOpenAtom)
	const getLive = useGetter(signalLiveAtom)
	const setLive = useSetter(signalLiveAtom)

	let timer: ReturnType<typeof setTimeout> | undefined
	const tick = (): void => {
		timer = setTimeout(
			() => {
				if (getState(signalLiveAtom)) arrive()
				tick()
			},
			ARRIVAL * (0.3 + Math.random() * 1.4),
		)
	}
	tick()
	onCleanup(() => {
		clearTimeout(timer)
	})

	const opened = () => getShown().find((signal) => signal.id === getOpen())
	const ask = (): void => {
		setQuery((now) => ({ ...now, open: true, typing: now.kept }))
	}
	const openCursor = (): void => {
		const id = getState(signalCursorAtom).id
		if (id !== undefined) setOpen(id)
	}

	const keys = (): FrameKey[] => [
		[`/`, `query`],
		[`j k`, `move`],
		...(getOpen() === undefined
			? ([[`enter`, `open`]] as FrameKey[])
			: ([[`esc`, `close`]] as FrameKey[])),
		[`q e`, `view`],
		[`l`, getLive() ? `pause` : `go live`],
	]
	const acts = (): FrameAct[] =>
		getOpen() === undefined
			? [
					{ icon: `search`, label: `query`, run: ask },
					{
						icon: getLive() ? `pause` : `play`,
						label: getLive() ? `pause` : `go live`,
						run: () => {
							setLive((live) => !live)
						},
					},
				]
			: [
					{
						icon: `back`,
						label: `back to the log`,
						run: () => {
							setOpen(undefined)
						},
					},
				]

	const said = (): SpaElement => (
		<>
			<b>{getView()}</b>
			<span>
				{getShown().length === getLog().length
					? `${getLog().length} requests`
					: `${getShown().length} of ${getLog().length}`}
			</span>
			<span>{getLive() ? `live` : `paused`}</span>
			{getQuery().kept === `` ? null : <span>“{getQuery().kept}”</span>}
		</>
	)

	return (
		<TemplateFrame
			title="signal box"
			views={VIEW_NAMES}
			view={getView()}
			onView={setView}
			filters={
				<FilterLine
					facets={FACET_NAMES.map((name) => ({
						name,
						value: getFilters()[name],
						options: [...FACETS[name]],
						onChoose: (option) => {
							setFacet(name, option)
						},
					}))}
					onClear={clearFilters}
				/>
			}
			said={said()}
			keys={keys()}
			acts={acts()}
			ask={
				getQuery().open
					? {
							label: `query`,
							placeholder: `status:5xx host:api latency:>800`,
							value: getQuery().typing,
							onInput: (typing) => {
								setQuery((now) => ({ ...now, typing }))
							},
							onEnd: (keep) => {
								setQuery((now) => ({
									open: false,
									typing: ``,
									kept: keep ? now.typing.trim() : now.kept,
								}))
							},
						}
					: undefined
			}
			onKey={(event) => {
				const key = keyOf(event)
				if (key === undefined) return
				const way = direction(key, `desk`)
				const page = turn(key, `desk`)
				if (key === `/`) ask()
				else if (way === `down` || key === `j`) stepCursor(1)
				else if (way === `up` || key === `k`) stepCursor(-1)
				else if (key === `Enter`) openCursor()
				else if (key === `Escape`) setOpen(undefined)
				else if (page !== undefined) turnView(page)
				else if (key === `l`) setLive((live) => !live)
				else return
				event.preventDefault()
			}}
		>
			<FrameColumn label="Log" front={getOpen() === undefined} weight={3}>
				<SignalLog />
			</FrameColumn>
			{opened() === undefined ? null : (
				<FrameColumn
					label="Request"
					need={2}
					front
					weight={2}
					heading={`${opened()?.method.toLowerCase()} ${opened()?.path}`}
				>
					<SignalDetail signal={opened()!} onNarrow={setFacet} />
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
