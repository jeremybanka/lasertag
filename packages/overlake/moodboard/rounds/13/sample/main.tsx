import "../../../../src/globals.css"

import { render } from "@atom.io/spa"
import { setState } from "atom.io"

import type { SampleWindow } from "../frame.ts"
import { SamplePage } from "./SamplePage.tsx"
import { toldAtom } from "./told.ts"

const root = document.documentElement
root.dataset[`accent`] = `rubedo`
const inside: SampleWindow = window
inside.tell = (told) => {
	root.dataset[`palette`] = told.palette
	root.dataset[`grain`] = told.grain ? `on` : `off`
	setState(toldAtom, told)
}
render(SamplePage, document.body)
