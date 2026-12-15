import type { Meta } from "@storybook/html-vite"

import {
	Blade,
	Boughs,
	Column,
	CutPaper,
	Horizon,
	LandFromTheEdge,
	MailAtWork,
	RaiseAHill,
	Reading,
	StartOnTheLand,
} from "./Skylights.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Experiments/Skylights" }
export default meta

export const ColumnOfSky = stage(Column)
export const HorizonSlot = stage(Horizon)
export const LeaningBlade = stage(Blade)
export const ContoursFromTheEdge = stage(LandFromTheEdge)
export const ContoursUnderThePointer = stage(RaiseAHill)
export const ContoursAsCutPaper = stage(CutPaper)
export const FirBoughs = stage(Boughs)
export const Mail = stage(MailAtWork)
export const Start = stage(StartOnTheLand)
export const Reader = stage(Reading)
