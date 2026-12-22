import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter, useSetter } from "@atom.io/spa"
import { getState, setState } from "atom.io"

import { FrameColumn } from "../kit/FrameColumn.tsx"
import { MOVE, useRecords } from "../../../src/desk/record-list.ts"
import type { FrameCommand, FrameHint } from "../kit/TemplateFrame.tsx"
import { TemplateFrame, turning } from "../kit/TemplateFrame.tsx"
import { ViewFilters } from "../kit/ViewFilters.tsx"
import type { Signal } from "./signal-data.ts"
import { LOG_END } from "./signal-data.ts"
import { SignalDetail } from "./SignalDetail.tsx"
import { SignalLog } from "./SignalLog.tsx"
import {
	arrive,
	resetSignals,
	signalList,
	signalLiveAtom,
	signalLogAtom,
	signalQuery,
	signalViews,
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
 * - Saved views across the top.
 * - The filters under them, each a word to press; the log and the
 *   histogram follow them at once.
 * - `/` opens the query in the bar: `status:5xx host:api latency:>800`.
 * - The keys that move go from request to request; Enter opens one beside the
 *   log, Escape closes it. In a phone's room it takes the log's place.
 * - f follows the log as it comes, and pauses it.
 */
export function SignalBox(props: { live?: boolean }): SpaElement {
	resetSignals(1500, props.live ? Date.now() : LOG_END)
	setState(signalLiveAtom, props.live ?? false)

	const getView = useGetter(signalViews.view)
	const requests = useRecords(signalList)
	const { getShown, getOpen } = requests
	const getLog = useGetter(signalLogAtom)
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

	/** The one that is open, still, if the log has since let it go. */
	let kept: Signal | undefined
	const opened = (): Signal | undefined => {
		kept = getLog().find((signal) => signal.id === getOpen()) ?? kept
		return kept
	}
	const commands = (): FrameCommand[] => [
		...requests.commands({ one: `request`, place: `log` }),
		{
			id: `live`,
			label: getLive() ? `pause` : `go live`,
			group: `log`,
			keys: [`f`],
			icon: getLive() ? `pause` : `play`,
			words: [`live`, `follow`, `tail`],
			on: getLive(),
			run: () => setLive((live) => !live),
		},
	]
	const hints = (): FrameHint[] => [
		`query`,
		MOVE,
		getOpen() === undefined ? `open` : `close`,
		turning(`view`),
		`live`,
	]
	const said = (): SpaElement => (
		<>
			<span>
				{getShown().length === getLog().length
					? `${getLog().length} requests`
					: `${getShown().length} of ${getLog().length}`}
			</span>
			<span>{getLive() ? `live` : `paused`}</span>
		</>
	)

	return (
		<TemplateFrame
			title="signal box"
			views={signalViews.names}
			view={getView()}
			onView={signalViews.show}
			filters={<ViewFilters of={signalViews} />}
			said={said()}
			commands={commands()}
			hints={hints()}
			acts={getOpen() === undefined ? [`query`, `live`] : [`close`]}
			find={signalQuery}
		>
			<FrameColumn label="Log" front={getOpen() === undefined} weight={3}>
				<SignalLog />
			</FrameColumn>
			{/* It asks whether one is open, not which: that would be news to the
			    whole frame each time a request arrives. */}
			{getOpen() === undefined ? null : (
				<FrameColumn
					label="Request"
					need={2}
					front
					weight={2}
					heading={`${opened()?.method.toLowerCase()} ${opened()?.path}`}
				>
					<SignalDetail signal={opened()!} onNarrow={signalViews.set} />
				</FrameColumn>
			)}
		</TemplateFrame>
	)
}
