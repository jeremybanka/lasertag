import type { SpaElement } from "@atom.io/spa"

import { Dispatch } from "./templates/dispatch/Dispatch.tsx"
import { GoodsYard } from "./templates/goods-yard/GoodsYard.tsx"
import { PostRoom } from "./templates/post-room/PostRoom.tsx"
import { Ridership } from "./templates/ridership/Ridership.tsx"
import { SignalBox } from "./templates/signal-box/SignalBox.tsx"

/** Signal box, live: a request arrives every little while. */
export function SignalBoxLive(): SpaElement {
	return <SignalBox live />
}

/** Signal box, paused at a fixed moment, so it looks the same every time. */
export function SignalBoxPaused(): SpaElement {
	return <SignalBox />
}

/** Dispatch, as a list grouped by status. */
export function DispatchList(): SpaElement {
	return <Dispatch />
}

/** Dispatch, as a board: a column for each status. */
export function DispatchBoard(): SpaElement {
	return <Dispatch layout="board" />
}

/** Goods yard, at its orders. */
export function GoodsYardOrders(): SpaElement {
	return <GoodsYard />
}

/** Goods yard, at its goods: a good opens in the desk's form rows. */
export function GoodsYardGoods(): SpaElement {
	return <GoodsYard view="goods" />
}

/** Ridership, over the last thirty days. */
export function RidershipMonth(): SpaElement {
	return <Ridership />
}

/** Post room, with the first letter open. */
export function PostRoomOpen(): SpaElement {
	return <PostRoom open />
}
