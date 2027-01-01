import type { Meta } from "@storybook/html-vite"

import { SkyPanes } from "./Backdrops.demo.tsx"
import {
	Arriving,
	BetweenSailings,
	Blade,
	Column,
	CrossesOnTheGlass,
	DayInParts,
	DocumentsAsSigils,
	Horizon,
	LandFromTheEdge,
	LockScreen,
	LogoOnTheGlass,
	MailAtWork,
	MovingBesideStill,
	PeopleAsSigils,
	QuestionAboutASheet,
	RaiseAHill,
	Reading,
	SealFinishes,
	SigilsInTheCorner,
	StartOnTheLand,
	TypeOnTheSky,
} from "./Skylights.demo.tsx"
import { stage } from "./SpaStage.ts"

const meta: Meta = { title: "Skylights" }
export default meta

export const Panes = stage(SkyPanes)
export const MovingAndStill = stage(MovingBesideStill)
export const ColumnOfSky = stage(Column)
export const HorizonSlot = stage(Horizon)
export const LeaningBlade = stage(Blade)
export const ContoursFromTheEdge = stage(LandFromTheEdge)
export const ContoursUnderThePointer = stage(RaiseAHill)
export const Mail = stage(MailAtWork)
export const Start = stage(StartOnTheLand)
export const Reader = stage(Reading)
export const SigilsForPeople = stage(PeopleAsSigils)
export const SigilsForDocuments = stage(DocumentsAsSigils)
export const SigilsInACorner = stage(SigilsInTheCorner)
export const SigilOnALockScreen = stage(LockScreen)
export const TypeOnGlass = stage(TypeOnTheSky)
export const SigilArriving = stage(Arriving)
export const OverlakeLogo = stage(LogoOnTheGlass)
export const SigilOnAQuestion = stage(QuestionAboutASheet)
export const SigilFinishes = stage(SealFinishes)
export const CrossesInADay = stage(DayInParts)
export const CrossesAtTheEnds = stage(BetweenSailings)
export const CrossesOnGlass = stage(CrossesOnTheGlass)
