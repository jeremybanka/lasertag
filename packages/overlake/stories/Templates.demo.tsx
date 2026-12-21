import type { SpaElement } from "@atom.io/spa"

import { Dispatch } from "./templates/dispatch/Dispatch.tsx"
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
