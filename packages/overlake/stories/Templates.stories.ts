import type { Meta } from "@storybook/html-vite"

import { stage } from "./SpaStage.ts"
import {
	DispatchBoard,
	DispatchList,
	SignalBoxLive,
	SignalBoxPaused,
} from "./Templates.demo.tsx"

const meta: Meta = { title: "Templates" }
export default meta

export const SignalBox = stage(SignalBoxLive)
export const SignalBoxStill = stage(SignalBoxPaused)
export const Dispatch = stage(DispatchList)
export const DispatchAsBoard = stage(DispatchBoard)
