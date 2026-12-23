import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import type { BarCommand, BarHint } from "overlake/desk"
import {
	DeskFrame,
	FrameColumn,
	moving,
	turning,
	useRecords,
} from "overlake/desk"

import {
	follow,
	pageSelector,
	signalFollowAtom,
	turnPage,
	turnToNewest,
} from "./page.ts"
import { SignalLog } from "./SignalLog.tsx"
import { SignalSheet } from "./SignalSheet.tsx"
import { signalFind, signalList, signalLogAtom, signalViews } from "./state.ts"
import { errorsSelector, nextError } from "./watch.ts"

/**
 * Signal box: a log of requests, to watch live and to search back through.
 *
 * This file is where to start. It has all that can be done, as one list of
 * commands, and the columns. `data.ts` says what a request is, `state.ts` has
 * the log and what is in view, and the README how to put in your own. `page.ts`
 * is how it is read a page at a time and `watch.ts` is what is watched, and
 * there is no need to read either to change the rest.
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
export function SignalBox(): SpaElement {
	const requests = useRecords(signalList)
	const getLog = useGetter(signalLogAtom)
	const getPage = useGetter(pageSelector)
	const getFollow = useGetter(signalFollowAtom)
	const getErrors = useGetter(errorsSelector)

	// The two that turn the page are never off, though there may be no page to
	// turn to: their hint would come and go as a page fills, and move the rest.
	const commands = (): BarCommand[] => [
		...requests.commands(),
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
	const hints = (): BarHint[] => [
		`query`,
		moving(),
		{ of: [`page-before`, `page-next`], say: `page` },
		requests.getOpen() === undefined ? `open` : `close`,
		`next-error`,
		turning(),
		`follow`,
	]
	const said = (): SpaElement => (
		<>
			<span>
				{requests.getShown().length === getLog().length
					? requests.said()
					: `${requests.getShown().length} of ${getLog().length}`}
			</span>
			{getFollow() ? <span>following</span> : null}
		</>
	)

	return (
		<DeskFrame
			title="signal box"
			views={signalViews}
			find={signalFind}
			said={said()}
			commands={commands()}
			hints={hints()}
			acts={
				requests.getOpen() === undefined
					? [`query`, `page-before`, `page-next`]
					: [`close`]
			}
		>
			<FrameColumn label="Log" weight={3}>
				<SignalLog />
			</FrameColumn>
			<FrameColumn
				of={signalList}
				weight={1.5}
				keeps
				heading={(signal) => `${signal.method.toLowerCase()} ${signal.path}`}
				draw={(signal) => <SignalSheet signal={signal} />}
			/>
		</DeskFrame>
	)
}
