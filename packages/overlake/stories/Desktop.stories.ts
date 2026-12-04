import type { Meta } from "@storybook/react-vite"

import {
	Controls,
	DateField,
	Keys,
	Overview,
	Rail,
	Workbench,
} from "./Desktop.demo.tsx"
import { Asking, Jumping, Lists } from "./DeskLists.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Experiments/Desktop" }
export default meta

export const Desk = stage(Workbench)
export const ZoomedOut = stage(Overview)
export const KeysUnderTheHand = stage(Keys)
export const ActionRail = stage(Rail)
export const ControlSet = stage(Controls)
export const DateEntry = stage(DateField)
export const ListsAndFolds = stage(Lists)
export const JumpList = stage(Jumping)
export const Question = stage(Asking)
