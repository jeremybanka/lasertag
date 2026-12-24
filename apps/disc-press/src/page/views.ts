import { savedViews } from "overlake/desk"

export type View = `burning` | `menus` | `player` | `tracks`

/** What there is to do with a disc, in the order that it is done. */
export const deskViews = savedViews<View, string>({
	key: `press`,
	views: { menus: {}, tracks: {}, player: {}, burning: {} },
})
