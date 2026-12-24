import type { SpaElement } from "@atom.io/spa"
import { onCleanup } from "@atom.io/spa"

import { Dispatch } from "../templates/dispatch/Dispatch.tsx"
import { openSample as openDispatch } from "../templates/dispatch/sample.ts"
import { GoodsYard } from "../templates/goods-yard/GoodsYard.tsx"
import { openSample as openYard } from "../templates/goods-yard/sample.ts"
import { PostRoom } from "../templates/post-room/PostRoom.tsx"
import { openSample as openPost } from "../templates/post-room/sample.ts"
import { Ridership } from "../templates/ridership/Ridership.tsx"
import {
	openSample as openRidership,
	reportOf,
} from "../templates/ridership/sample.ts"
import { openReports } from "../templates/ridership/state.ts"
import { openSample as openSignals } from "../templates/signal-box/sample.ts"
import { SignalBox } from "../templates/signal-box/SignalBox.tsx"

/** Signal box, live: a request arrives every little while. */
export function SignalBoxLive(): SpaElement {
	onCleanup(openSignals({ live: true }))
	return <SignalBox />
}

/** Signal box, paused at a fixed moment, so it looks the same every time. */
export function SignalBoxPaused(): SpaElement {
	onCleanup(openSignals())
	return <SignalBox />
}

/** Dispatch, as a list grouped by status. */
export function DispatchList(): SpaElement {
	openDispatch()
	return <Dispatch />
}

/** Dispatch, as a board: a column for each status. */
export function DispatchBoard(): SpaElement {
	openDispatch(`board`)
	return <Dispatch />
}

/** Goods yard, at its orders. */
export function GoodsYardOrders(): SpaElement {
	openYard()
	return <GoodsYard />
}

/** Goods yard, at its goods: a good opens in the desk's form rows. */
export function GoodsYardGoods(): SpaElement {
	openYard(`goods`)
	return <GoodsYard />
}

/** Ridership, over the last thirty days. */
export function RidershipMonth(): SpaElement {
	onCleanup(openRidership())
	return <Ridership />
}

/**
 * Ridership, asking somewhere slow: each report takes two seconds. Until the
 * first there is a blank one, and after that the one before, both faint.
 */
export function RidershipSlowly(): SpaElement {
	onCleanup(openRidership())
	openReports(
		(question) =>
			new Promise((resolve) => {
				setTimeout(() => {
					resolve(reportOf(question))
				}, 2000)
			}),
	)
	return <Ridership />
}

/** Post room, with the first letter open. */
export function PostRoomOpen(): SpaElement {
	openPost({ open: true })
	return <PostRoom />
}
