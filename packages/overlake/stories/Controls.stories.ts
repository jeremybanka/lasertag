import type { Meta } from "@storybook/html-vite"

import {
	Accents,
	Alarms,
	Buttons,
	Choices,
	DatePage,
	Dates,
	Inputs,
	TimePage,
	Times,
} from "./Controls.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Controls" }
export default meta

export const ButtonSet = stage(Buttons)
export const TextEntry = stage(Inputs)
export const ChoiceSet = stage(Choices)
export const DateEntry = stage(Dates)
export const ChooseDate = stage(DatePage)
export const TimeEntry = stage(Times)
export const ChooseTime = stage(TimePage)
export const AccentEntry = stage(Accents)
export const AlarmEntry = stage(Alarms)
