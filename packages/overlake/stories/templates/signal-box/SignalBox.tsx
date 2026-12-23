import type { SpaElement } from "@atom.io/spa"
import { onCleanup, useGetter } from "@atom.io/spa"

import { FrameColumn } from "../kit/FrameColumn.tsx"
import { MOVE, useRecords } from "../../../src/desk/record-list.ts"
import type { FrameCommand, FrameHint } from "../kit/TemplateFrame.tsx"
import { TemplateFrame, turning } from "../kit/TemplateFrame.tsx"
import { ViewFilters } from "../kit/ViewFilters.tsx"
import type { Signal } from "./signal-data.ts"
import { LOG_END } from "./signal-data.ts"
import { SignalDetail } from "./SignalDetail.tsx"
import { nextError } from "./SignalErrors.tsx"
import { SignalLog } from "./SignalLog.tsx"
import { FRESH } from "./signal-time.ts"
import { errorsSelector } from "./signal-picture.ts"
import {
	arrive,
	follow,
	openSignalSelector,
	pageSelector,
	resetSignals,
	signalFollowAtom,
	signalList,
	signalLogAtom,
	signalQuery,
	signalViews,
	turnPage,
	turnToNewest,
} from "./signal-state.ts"

/** How often a request arrives while the log is live, on average. */
const ARRIVAL = 700

/**
 * The column of the request that is open. It reads for itself which one that
 * is, so that going from one to the next is no news to the log beside it.
 */
function SignalRecord(): SpaElement {
	const getOpen = useGetter(signalList.opened)
	const getOpened = useGetter(openSignalSelector)
	/** The one that is open, still, if the log has since let it go. */
	let kept: Signal | undefined
	// It is given the request itself. If it looked it up as it drew, it would
	// look once more as it closed, when there is none.
	const record = (): SpaElement | null => {
		kept = getOpen() === undefined ? undefined : (getOpened() ?? kept)
		return kept === undefined ? null : (
			<FrameColumn
				label="Request"
				need={2}
				front
				weight={1.5}
				heading={`${kept.method.toLowerCase()} ${kept.path}`}
			>
				<SignalDetail signal={kept} onNarrow={signalViews.set} />
			</FrameColumn>
		)
	}
	return <>{record()}</>
}

/**
 * Signal box: a log of requests, to watch live and to search back through.
 *
 * Based on OpenStatus's open-source "infinite" data table (a live log of
 * requests with facets beside it, a histogram over it and a request opened
 * in a sheet), with the queries of Grafana's log explorer and the map down
 * the side of a code editor. Their behavior, drawn in Overlake: the facets are
 * a line of words, a saved view is a pivot header, the query is typed in the
 * bar, and an open request is a column of its own beside the log rather than a
 * sheet over it.
 *
 * A log that comes in all day is two things, and they are kept apart: a
 * board to watch, and a page to read. One rule holds for both. Nothing on the
 * screen moves because something else arrived: what is new goes in an empty
 * place, or changes a value where it stands.
 *
 * - The board (`SignalBoard`): each service's last ten minutes, in its place.
 * - The page (`SignalPage`): the log, written downwards. When it is full it
 *   stands until the reader turns it. f follows, and it turns by itself.
 * - The map (`SignalMap`): all of the log, and a window on it that is the page.
 * - The errors (`SignalErrors`): one line for each kind, with a line home to
 *   the map. n goes to the next.
 * - Saved views across the top, and the filters under them, each a word to
 *   press. The page, the map and the errors follow them; the board shows all.
 * - `/` opens the query in the bar: `status:5xx host:api latency:>800`.
 * - The keys that move go from request to request, and to the page before and
 *   the next; Enter opens a request beside the log, Escape closes it. In a
 *   phone's room it takes the log's place.
 */
export function SignalBox(props: { live?: boolean }): SpaElement {
	const live = props.live ?? false
	// What is there when it is opened did not come just now, and does not arrive.
	resetSignals(1500, live ? Date.now() - FRESH : LOG_END)

	const getView = useGetter(signalViews.view)
	const requests = useRecords(signalList)
	const { getShown, getOpen } = requests
	const getLog = useGetter(signalLogAtom)
	const getPage = useGetter(pageSelector)
	const getFollow = useGetter(signalFollowAtom)
	const getErrors = useGetter(errorsSelector)

	let timer: ReturnType<typeof setTimeout> | undefined
	const tick = (): void => {
		timer = setTimeout(
			() => {
				arrive()
				tick()
			},
			ARRIVAL * (0.3 + Math.random() * 1.4),
		)
	}
	if (live) tick()
	onCleanup(() => {
		clearTimeout(timer)
	})

	// The two that turn the page are never off, though there may be no page to
	// turn to: their hint would come and go as a page fills, and move the rest.
	const commands = (): FrameCommand[] => [
		...requests.commands({ one: `request`, place: `log` }),
		{
			id: `page-before`,
			label: `page before`,
			title: `turn back a page`,
			group: `log`,
			role: `left`,
			icon: `back`,
			run: () => {
				turnPage(-1)
			},
		},
		{
			id: `page-next`,
			label: `next page`,
			title: `turn the page`,
			group: `log`,
			role: `right`,
			icon: `next`,
			run: () => {
				turnPage(1)
			},
		},
		{
			id: `newest`,
			label: `newest`,
			title: `turn to the newest page`,
			group: `log`,
			keys: [`End`],
			words: [`latest`, `last`, `end`],
			off: getPage().after === 0 && `nothing is newer`,
			run: turnToNewest,
		},
		{
			id: `next-error`,
			label: `next error`,
			title: `go to the next error`,
			group: `log`,
			keys: [`n`],
			words: [`fault`, `trouble`, `5xx`],
			off: getErrors().length === 0 && `there is no error in view`,
			run: nextError,
		},
		{
			id: `follow`,
			label: getFollow() ? `stand still` : `follow`,
			title: getFollow()
				? `keep the page until it is turned`
				: `turn each page as it fills`,
			group: `log`,
			keys: [`f`],
			icon: getFollow() ? `pause` : `play`,
			words: [`live`, `tail`],
			on: getFollow(),
			run: follow,
		},
	]
	const hints = (): FrameHint[] => [
		`query`,
		MOVE,
		{ of: [`page-before`, `page-next`], say: `page` },
		getOpen() === undefined ? `open` : `close`,
		`next-error`,
		turning(`view`),
		`follow`,
	]
	const said = (): SpaElement => (
		<>
			<span>
				{getShown().length === getLog().length
					? `${getLog().length} requests`
					: `${getShown().length} of ${getLog().length}`}
			</span>
			{getFollow() ? <span>following</span> : null}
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
			acts={
				getOpen() === undefined
					? [`query`, `page-before`, `page-next`]
					: [`close`]
			}
			find={signalQuery}
		>
			<FrameColumn label="Log" front={getOpen() === undefined} weight={3}>
				<SignalLog />
			</FrameColumn>
			<SignalRecord />
		</TemplateFrame>
	)
}
