import type { SpaElement } from "@atom.io/spa"

import { hotbarOf } from "../../../src/foundations/index.ts"
import {
	PostRoomOpen,
	RidershipMonth,
} from "../../../stories/Templates.demo.tsx"
import { hotbarKept } from "../../../stories/templates/kit/frame-state.ts"
import type { ViewName } from "./cards.ts"

export const VIEWS: Record<ViewName, () => SpaElement> = {
	post: PostRoomOpen,
	report: RidershipMonth,
}

/** What is kept before a view is shown: nobody's pins but the sample's own. */
export function before(): void {
	localStorage.removeItem(hotbarKept(`ridership`))
	const pins = [`done`, `later`, `star`, `throw-out`, `unread`]
	const shifted = [`find`, `answer`, `undo`, `redo`]
	localStorage.setItem(
		hotbarKept(`post room`),
		JSON.stringify(hotbarOf([...pins, ...pins.map(() => null), ...shifted])),
	)
}
