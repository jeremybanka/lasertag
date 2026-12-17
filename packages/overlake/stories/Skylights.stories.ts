import type { Meta } from "@storybook/html-vite"

import {
	Arriving,
	Blade,
	Boughs,
	Column,
	CutPaper,
	DocumentsAsSigils,
	Horizon,
	LandFromTheEdge,
	LockScreen,
	MailAtWork,
	PeopleAsSigils,
	QuestionAboutASheet,
	RaiseAHill,
	Reading,
	SigilsInTheCorner,
	StartOnTheLand,
	TypeOnTheSky,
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
export const SigilsForPeople = stage(PeopleAsSigils)
export const SigilsForDocuments = stage(DocumentsAsSigils)
export const SigilsInACorner = stage(SigilsInTheCorner)
export const SigilOnALockScreen = stage(LockScreen)
export const TypeOnGlass = stage(TypeOnTheSky)
export const SigilArriving = stage(Arriving)
export const SigilOnAQuestion = stage(QuestionAboutASheet)
