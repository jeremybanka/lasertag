import "../../../src/globals.css"
import "../../../stories/stage.css"
import "./views.css"

import { floatingCapability } from "@atom.io/spa/floating"
import { stage } from "@atom.io/spa/storybook"

import type { ViewName } from "./cards.ts"
import type { SampleWindow } from "./frame.ts"
import { before, PREPARE, VIEWS } from "./views.tsx"

const name = new URLSearchParams(location.search).get(`view`) as ViewName

/** The styles the card lays over the real thing. */
const styles = document.createElement(`style`)
document.head.append(styles)

const self = window as SampleWindow
self.tell = ({ palette, grain, style, dial }) => {
	const root = document.documentElement
	root.dataset[`palette`] = palette
	if (grain) delete root.dataset[`grain`]
	else root.dataset[`grain`] = `off`
	root.style.setProperty(`--dial`, String(dial))
	styles.textContent = style
}

before(name)
const host = stage(VIEWS[name], { capabilities: [floatingCapability()] })(
	{},
	{ canvasElement: document.body, abortSignal: new AbortController().signal },
)
document.body.append(host)
void document.fonts.ready.then(() => PREPARE[name]?.())
