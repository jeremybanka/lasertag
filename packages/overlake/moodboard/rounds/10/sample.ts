import "../../../src/globals.css"
import "../../../stories/stage.css"
import "./views.css"

import { floatingCapability } from "@atom.io/spa/floating"
import { stage } from "@atom.io/spa/storybook"

import type { SkyPaletteName } from "../../../src/sky.ts"
import { BOARDS } from "./boards.ts"
import type { ViewName } from "./cards.ts"
import type { SampleWindow } from "./frame.ts"
import { VIEWS } from "./views.tsx"

const asked = new URLSearchParams(location.search)
const name = asked.get(`view`) as ViewName
const card = asked.get(`card`) ?? ``

/** The accent, over the one the sky has of its own. */
const styles = document.createElement(`style`)
document.head.append(styles)

const self = window as SampleWindow
self.tell = ({ palette, grain, accent, held }) => {
	const root = document.documentElement
	root.dataset[`palette`] = palette
	if (grain) delete root.dataset[`grain`]
	else root.dataset[`grain`] = `off`
	styles.textContent = `:root[data-palette] { ${accent} }`
	const board = document.querySelector<HTMLElement>(`accent-board`)
	if (board) BOARDS[name]?.(board, palette as SkyPaletteName, held, card)
}

document.body.append(
	stage(VIEWS[name], { capabilities: [floatingCapability()] })(
		{},
		{ canvasElement: document.body, abortSignal: new AbortController().signal },
	),
)
