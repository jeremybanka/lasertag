import type { SpaElement } from "@atom.io/spa"
import { useGetter } from "@atom.io/spa"
import { getState } from "atom.io"

import { HOSTS } from "./signal-data.ts"
import {
	boardSelector,
	CELLS,
	momentOnBoard,
	unreadSelector,
} from "./signal-picture.ts"
import { signalLogAtom, turnToMoment } from "./signal-state.ts"
import { isFresh, minuteOf } from "./signal-time.ts"
import css from "./SignalBoard.module.css"

/** What has gone wrong in a cell. It grows up from the line it stands on. */
function BoardMark(props: {
	at: number
	x: number
	lane: number
	height: number
	server: boolean
}): SpaElement {
	const fresh = isFresh(props.at)
	return (
		<rect
			x={props.x}
			y={props.lane + 1 - props.height}
			width={0.84}
			height={props.height}
			data-fault={props.server ? `server` : `client`}
			data-fresh={fresh ? `` : undefined}
		/>
	)
}

/**
 * The board: every service on a line of its own, and its last ten minutes, ten
 * seconds to a cell. It is to be watched from across a room, so it says one
 * thing: whether anything is wrong, and where.
 *
 * Nothing on it moves. The services keep their places, and so do the cells: a
 * cell rises as requests come in its ten seconds, and stays until the sweep
 * comes round again. While all is well it is in the page's soft ink alone. A
 * server's fault fills its cell in the error color, and is counted after the
 * service's name until somebody has looked at it. A service with none to look
 * at has a grey 0, so the counts are a column whatever is in it.
 *
 * It shows everything, whatever the log is narrowed to. A press on it turns
 * the log to that moment.
 */
export function SignalBoard(): SpaElement {
	const getBoard = useGetter(boardSelector)
	const getUnread = useGetter(unreadSelector)
	return (
		<signal-board class={css.class}>
			<ul aria-label="Services">
				{HOSTS.map((host, lane) => {
					const unread = getUnread()[lane] ?? 0
					return (
						<li key={host}>
							<span>{host}</span>
							<b
								key={unread}
								title={`${unread} not looked at`}
								data-none={unread === 0 ? `` : undefined}
							>
								{unread}
							</b>
						</li>
					)
				})}
			</ul>
			<board-cells
				title="turn the log to this moment"
				style={{ "--head": (getBoard().head + 1) / CELLS }}
				onClick={(event) => {
					const box = event.currentTarget.getBoundingClientRect()
					turnToMoment(
						momentOnBoard(
							getBoard().head,
							getState(signalLogAtom).at(-1)?.at ?? 0,
							(event.clientX - box.left) / box.width,
						),
					)
				}}
			>
				<svg
					viewBox={`0 0 ${CELLS} ${HOSTS.length}`}
					preserveAspectRatio="none"
					aria-hidden="true"
				>
					<path d={getBoard().busy} />
					{getBoard().marks.map((mark) => (
						<BoardMark {...mark} key={mark.key} />
					))}
				</svg>
			</board-cells>
			<board-minutes aria-hidden="true">
				{getBoard().minutes.map((at, minute) => (
					<small key={minute}>{at === undefined ? `` : minuteOf(at)}</small>
				))}
			</board-minutes>
		</signal-board>
	)
}
