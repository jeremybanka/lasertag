import type { SpaElement } from "@atom.io/spa"
import { setState } from "atom.io"

import { hotbarOf } from "../../../src/foundations/index.ts"
import {
	DispatchBoard,
	PostRoomOpen,
	RidershipMonth,
} from "../../../stories/Templates.demo.tsx"
import {
	framePaletteAtoms,
	hotbarKept,
} from "../../../stories/templates/kit/frame-state.ts"
import { PostRoom } from "../../../stories/templates/post-room/PostRoom.tsx"
import { VIEWS as BOX } from "../../../stories/templates/post-room/post-state.ts"
import type { ViewName } from "./cards.ts"

function PostRoomBox(): SpaElement {
	return <PostRoom />
}

export const VIEWS: Record<ViewName, () => SpaElement> = {
	board: DispatchBoard,
	box: PostRoomBox,
	palette: PostRoomOpen,
	phone: PostRoomOpen,
	"phone-palette": PostRoomOpen,
	pinning: PostRoomOpen,
	report: RidershipMonth,
	"views-pinned": PostRoomBox,
}

/** Puts what each frame keeps between visits as the sample needs it. */
function keep(title: string, pins: readonly string[] | undefined): void {
	if (pins === undefined) localStorage.removeItem(hotbarKept(title))
	else localStorage.setItem(hotbarKept(title), JSON.stringify(hotbarOf(pins)))
}

/** What is kept before a view is shown: nobody's pins but the sample's own. */
export function before(name: ViewName): void {
	keep(`dispatch`, undefined)
	keep(`ridership`, undefined)
	keep(
		`post room`,
		name === `views-pinned`
			? BOX.map((view) => `frame:view:${view}`)
			: name === `pinning`
				? [`done`, `later`]
				: undefined,
	)
}

function openPalette(pinning?: string): void {
	setState(framePaletteAtoms, `post room`, {
		open: true,
		query: ``,
		index: 0,
		pinning,
	})
}

/** What has to be done after a view is shown, before it shows what it is for. */
export const PREPARE: Partial<Record<ViewName, () => void>> = {
	palette: () => {
		openPalette()
	},
	"phone-palette": () => {
		openPalette()
	},
	pinning: () => {
		openPalette(`star`)
	},
}
