import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FilterLine } from "../kit/FilterLine.tsx"
import { FrameColumn } from "../kit/FrameColumn.tsx"
import type { FrameCommand, FrameHint } from "../kit/TemplateFrame.tsx"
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

	const shut = (): string | undefined =>
		getOpen() === undefined ? `no request is open` : undefined
	const commands = (): FrameCommand[] => [
		{
			id: `query`,
			name: `query the log`,
			brief: `query`,
			group: `log`,
			keys: [`/`],
			icon: `search`,
			words: [`find`, `filter`, `search`],
			run: ask,
		},
		{
			id: `next`,
			name: `next request`,
			group: `log`,
			keys: [`j`, `ArrowDown`, `s`],
			run: () => stepCursor(1),
		},
		{
			id: `previous`,
			name: `request before`,
			group: `log`,
			keys: [`k`, `ArrowUp`, `w`],
			run: () => stepCursor(-1),
		},
		{
			id: `open`,
			name: `open the request`,
			brief: `open`,
			group: `request`,
			keys: [`Enter`],
			off: getOpen() === undefined ? undefined : `it is open`,
			run: openCursor,
		},
		{
			id: `close`,
			name: `back to the log`,
			brief: `close`,
			group: `request`,
			keys: [`Escape`],
			icon: `back`,
			off: shut(),
			run: () => {
				setOpen(undefined)
			},
		},
		{
			id: `live`,
			name: getLive() ? `pause` : `go live`,
			group: `log`,
			keys: [`l`],
			icon: getLive() ? `pause` : `play`,
			words: [`live`, `follow`, `tail`],
			on: getLive(),
			run: () => {
				setLive((live) => !live)
			},
		},
	]
	const hints = (): FrameHint[] => [
		`query`,
		{ of: [`next`, `previous`], say: `move` },
		`open`,
		`close`,
		{ of: [`frame:view-before`, `frame:view-next`], say: `view` },
		`live`,
	]
	const acts = (): string[] =>
		getOpen() === undefined ? [`query`, `live`] : [`close`]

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
			commands={commands()}
			hints={hints()}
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
